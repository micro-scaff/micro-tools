import * as jsonc from "jsonc-parser";

import {
  lstatSync,
  readFileSync,
  readdirSync
} from "node:fs";
import {
  join
} from "node:path";

interface IConfigOptions {
  cwd: string;
  framework: "vue" | "react" | "base" | "node";
  typescript: boolean;
  tailwind: boolean;
  next: boolean;
  selected: string[];
  scripts: Record<string, string>;
  strategy: "skip" | "merge" | "overwrite";
}

interface IConfigPlan {
  files: {
    path: string;
    content: string;
  }[];
  scripts: Record<string, string>;
  warnings: string[];
}

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function readConfig(cwd: string, file: string): string | undefined {
  const path = join(cwd, file);

  const stat = lstatSync(path, {
    throwIfNoEntry: false
  });

  if (!stat) {
    return undefined;
  }

  if (!stat.isFile() || stat.nlink > 1) {
    throw new Error(`为避免改动链接或其他特殊文件，请先检查 ${file}`);
  }

  return readFileSync(path, "utf8");
}

// JSONC 文件可能带有 Unicode 字节序标记。
// cspell:ignore FEFF
function parseConfig(text: string): Record<string, unknown> | undefined {
  const errors: jsonc.ParseError[] = [];

  const value: unknown = jsonc.parse(text.replace(/^\u{FEFF}/u, ""), errors, {
    allowTrailingComma: true
  });

  return errors.length > 0 || !isObject(value) ? undefined : value;
}

// 只编辑需要增加的属性，保留 JSONC 注释、路径别名和已有预设的优先级。
function mergeTsconfig(text: string, config: Record<string, unknown>, preset: string, defaults: Record<string, unknown>): string | undefined {
  const inherited = config.extends;

  const compiler = config.compilerOptions === undefined ? {} : config.compilerOptions;

  if (!isObject(compiler) || (inherited !== undefined && typeof inherited !== "string" && !(Array.isArray(inherited) && inherited.every(item => {
    return typeof item === "string";
  })))) {
    return undefined;
  }

  const bom = text.startsWith("\u{FEFF}") ? "\u{FEFF}" : "";

  let output = text.slice(bom.length);

  const indentation = (/^([\t ]+)"/mu).exec(output)?.[1] ?? "  ";

  const formattingOptions = {
    insertSpaces: !indentation.includes("\t"),
    tabSize: indentation.length,
    eol: output.includes("\r\n") ? "\r\n" : "\n"
  };

  function edit(path: (string | number)[], value: unknown, isArrayInsertion = false): void {
    output = jsonc.applyEdits(output, jsonc.modify(output, path, value, {
      formattingOptions,
      isArrayInsertion
    }));
  }

  if (Array.isArray(inherited)) {
    if (!inherited.includes(preset)) {
      edit([
        "extends",
        0
      ], preset, true);
    }
  } else if (inherited !== preset) {
    edit([
      "extends"
    ], inherited ? [
      preset,
      inherited
    ] : preset);
  }

  for (const [
    key,
    value
  ] of Object.entries(defaults)) {
    if (!Object.hasOwn(compiler, key)) {
      edit([
        "compilerOptions",
        key
      ], value);
    }
  }

  return bom + output;
}

function planTypescript(options: IConfigOptions, plan: IConfigPlan): string | undefined {
  const {
    cwd, framework, next, strategy, typescript
  } = options;

  let path = "tsconfig.json";

  let text = readConfig(cwd, path);

  let config = text === undefined ? undefined : parseConfig(text);

  const target = framework === "node" ? "tsconfig.node.json" : "tsconfig.app.json";

  // Vite 等项目的入口只负责 references，不向其注入应用配置，也不跟随任意引用路径。
  if (Array.isArray(config?.references) && config.references.length > 0) {
    if (config.references.every(item => {
      return !(isObject(item) && (item.path === target || item.path === `./${target}`));
    })) {
      plan.warnings.push("tsconfig.json 引用了其他项目，请手动为目标项目配置 TypeScript。");

      return;
    }

    path = target;
    text = readConfig(cwd, path);
    config = text === undefined ? undefined : parseConfig(text);
  } else if (text === undefined) {
    const standalone = readConfig(cwd, target);

    if (standalone !== undefined) {
      path = target;
      text = standalone;
      config = parseConfig(text);
    } else if (readConfig(cwd, "jsconfig.json") !== undefined) {
      plan.warnings.push("已有 jsconfig.json，请先迁移其中的配置，已跳过 TypeScript 配置。");

      return;
    }
  }

  if (text !== undefined && !config) {
    plan.warnings.push(`${path} 无法解析，已保留原文件。`);

    return;
  }

  const preset = `@mt-kit/ts-config/${framework === "base" ? "app" : framework}.json`;

  const defaults = {
    ...(!typescript && {
      allowJs: true
    }),
    ...((framework === "vue" || framework === "base") && {
      emitDeclarationOnly: false
    }),
    ...(framework === "react" && !next && {
      plugins: []
    })
  };

  const fresh = `${JSON.stringify({
    extends: preset,
    compilerOptions: {
      ...defaults,
      noEmit: true
    }
  }, null, 2) }\n`;

  let content = fresh;

  if (config && text !== undefined && strategy !== "overwrite") {
    if (strategy === "skip") {
      if (config.extends !== preset && !(Array.isArray(config.extends) && config.extends.includes(preset))) {
        plan.warnings.push(`已有 ${path}，已跳过。可选择合并以引入 ${preset}。`);
      }

      content = text;
    } else {
      const merged = mergeTsconfig(text, config, preset, defaults);

      if (!merged) {
        plan.warnings.push(`${path} 中的 extends 或 compilerOptions 无法合并，已保留原文件。`);

        return;
      }

      content = merged;
    }
  }

  if (content !== text) {
    plan.files.push({
      path,
      content
    });
  }

  const command = framework === "vue" ? "vue-tsc" : "tsc";

  return `${command} --noEmit${path === "tsconfig.json" ? "" : ` -p ${path}`}`;
}

export function planConfigs(options: IConfigOptions): IConfigPlan {
  const {
    cwd, selected, scripts, strategy, framework, tailwind
  } = options;

  const plan: IConfigPlan = {
    files: [],
    scripts: {},
    warnings: []
  };

  const entries = readdirSync(cwd);

  const pkg = parseConfig(readConfig(cwd, "package.json") ?? "{}") ?? {};

  function script(key: string, command: string): void {
    if (!Object.hasOwn(scripts, key)) {
      plan.scripts[key] = command;
    } else if (scripts[key] !== command) {
      plan.warnings.push(`已保留现有脚本 ${key}。`);
    }
  }

  // JS 配置可能执行任意代码。只比较文本，避免动态导入和基于正则的源码改写。
  function moduleConfig(key: string, filename: string, alternatives: RegExp, content: string): void {
    if (Object.hasOwn(pkg, key)) {
      plan.warnings.push(`已保留 package.json 中的 ${key} 配置，跳过 ${filename}。`);

      return;
    }

    const existing = entries.filter(entry => {
      return alternatives.test(entry);
    });

    const path = existing[0] ?? filename;

    const text = readConfig(cwd, path);

    if (text === content) {
      return;
    }

    if (text !== undefined) {
      const esm = path.endsWith(".mjs") || (path.endsWith(".js") && pkg.type === "module");

      if (strategy !== "overwrite" || !esm || existing.length !== 1) {
        plan.warnings.push(`已保留 ${existing.join("、")}。请手动合并 ${filename} 的配置。\n${content.trim()}`);

        return;
      }
    }

    plan.files.push({
      path,
      content
    });
  }

  if (selected.includes("@mt-kit/eslint-config")) {
    const name = framework === "vue" || framework === "react" ? `${framework.toUpperCase()} as default` : "default";

    const flat = /^eslint\.config\.[cm]?[jt]s$/u;

    const legacy = Object.hasOwn(pkg, "eslintConfig") || entries.some(file => {
      return (/^\.eslintrc(?:\.(?:c?js|json|ya?ml))?$/u).test(file);
    });

    if (legacy && entries.every(file => {
      return !flat.test(file);
    })) {
      plan.warnings.push("ESLint 10 无法使用现有的 .eslintrc 或 package.json 中的 eslintConfig。请先迁移到扁平配置，已跳过 ESLint 配置和脚本。");
    } else {
      moduleConfig("eslintConfig", "eslint.config.mjs", flat, `export { ${name} } from "@mt-kit/eslint-config";\n`);
      script("lint:eslint", "eslint .");
      script("lint:eslint:fix", "eslint . --fix");
    }
  }

  if (selected.includes("@mt-kit/prettier-config")) {
    const preset = `@mt-kit/prettier-config${tailwind ? "/default" : ""}`;

    moduleConfig("prettier", ".prettierrc.mjs", /^(?:prettier\.config\.[cm]?[jt]s|\.prettierrc(?:\.(?:[cm]?[jt]s|json5?|ya?ml|toml))?)$/u, `export { default } from "${preset}";\n`);
    const files = selected.includes("@mt-kit/eslint-config") ? "\"**/*.{json5,md,mdx,yaml,yml}\"" : ".";

    const command = `prettier ${files} "!**/{pnpm-lock.yaml,package-lock.json,npm-shrinkwrap.json}" --no-error-on-unmatched-pattern`;

    script("lint:prettier", `${command} --check`);
    script("lint:prettier:fix", `${command} --write`);
  }

  if (selected.includes("@mt-kit/stylelint-config")) {
    const suffix = framework === "vue" || framework === "react" ? `/${framework}` : "";

    const files = framework === "vue" ? "**/*.{css,vue}" : "**/*.css";

    const alternatives = /^(?:stylelint\.config\.[cm]?[jt]s|\.stylelintrc(?:\.(?:[cm]?[jt]s|json|ya?ml))?)$/u;

    moduleConfig("stylelint", "stylelint.config.mjs", alternatives, `export default {\n  extends: [\n    "@mt-kit/stylelint-config${suffix}"\n  ]\n};\n`);
    script("lint:css", `stylelint "${files}" --allow-empty-input`);
    script("lint:css:fix", `stylelint "${files}" --allow-empty-input --fix`);
  }

  if (selected.includes("@mt-kit/ts-config")) {
    const command = planTypescript(options, plan);

    if (command) {
      script("typecheck", command);
    }
  }

  return plan;
}
