/**
 * 根据所选配置包和项目现状规划文件与脚本变更。
 * 预览和切换策略时都可以重新计算计划，实际写入由 applyPlan 负责。
 */
import * as jsonc from "jsonc-parser";

import {
  lstatSync,
  readFileSync,
  readdirSync
} from "node:fs";
import {
  join
} from "node:path";

/** 项目检测结果及用户选择。cwd 指向目标包，工作区中各子包独立检查配置。 */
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

/** files 保存相对路径和变更后的完整文本，scripts 只包含需要新增的命令。 */
interface IConfigPlan {
  files: {
    path: string;
    content: string;
  }[];
  scripts: Record<string, string>;
  warnings: string[];
}

/** 校验 JSON 对象，排除 typeof 同样返回 "object" 的 null 和数组。 */
function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

/**
 * 区分文件缺失和文件内容为空，只有缺失时才返回 undefined。
 * 用 lstat 检查路径本身，拒绝符号链接、多重硬链接和非常规文件。
 */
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

// cspell:ignore FEFF
/** 忽略开头的字节序标记，允许 JSONC 注释和尾逗号。有解析错误时丢弃不完整的结果。 */
function parseConfig(text: string): Record<string, unknown> | undefined {
  const errors: jsonc.ParseError[] = [];

  const value: unknown = jsonc.parse(text.replace(/^\u{FEFF}/u, ""), errors, {
    allowTrailingComma: true
  });

  return errors.length > 0 || !isObject(value) ? undefined : value;
}

/** 按属性增量合并 tsconfig，保留注释和已有选项。字段结构不符合预期时交给调用方提示。 */
function mergeTsconfig(text: string, config: Record<string, unknown>, preset: string, defaults: Record<string, unknown>): string | undefined {
  const inherited = config.extends;

  const compiler = config.compilerOptions === undefined ? {} : config.compilerOptions;

  if (!isObject(compiler) || (inherited !== undefined && typeof inherited !== "string" && !(Array.isArray(inherited) && inherited.every(item => {
    return typeof item === "string";
  })))) {
    return undefined;
  }

  // 编辑时暂时移除字节序标记，按原文的缩进和换行风格插入内容，返回前再补回标记。
  const bom = text.startsWith("\u{FEFF}") ? "\u{FEFF}" : "";

  let output = text.slice(bom.length);

  const indentation = (/^([\t ]+)"/mu).exec(output)?.[1] ?? "  ";

  const formattingOptions = {
    insertSpaces: !indentation.includes("\t"),
    tabSize: indentation.length,
    eol: output.includes("\r\n") ? "\r\n" : "\n"
  };

  /** 上一次修改会改变字符偏移量，每次都在最新文本上计算并应用编辑。 */
  function edit(path: (string | number)[], value: unknown, isArrayInsertion = false): void {
    output = jsonc.applyEdits(output, jsonc.modify(output, path, value, {
      formattingOptions,
      isArrayInsertion
    }));
  }

  // TypeScript 中后面的预设可以覆盖前面的同名选项，因此把缺少的预设插到最前面。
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

  // 只补齐当前文件未显式声明的选项，保留 false、空数组等有效取值。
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

/**
 * 找到实际参与类型检查的配置，将文件变更和警告加入计划，并返回对应的检查命令。
 * 无法确定目标或处理已有配置时返回 undefined，调用方也会跳过 typecheck 脚本。
 */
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

    // 没有根配置时先复用框架对应的独立文件。若只有 jsconfig.json，留给用户迁移。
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

  // 即使选择覆盖，也保留解析失败的文件，避免丢失尚未修复的配置。
  if (text !== undefined && !config) {
    plan.warnings.push(`${path} 无法解析，已保留原文件。`);

    return;
  }

  const preset = `@mt-kit/ts-config/${framework === "base" ? "app" : framework}.json`;

  // Vue 和通用 Web 预设继承了仅生成声明文件的设置，类型检查时将其关闭。
  // React 预设自带 Next.js 插件，普通 React 项目用空数组取消继承该插件。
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

  // 新建或覆盖时默认只做类型检查。合并时不强制写入 noEmit，避免改变已有构建的输出。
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

  // skip 仅保留原文件，仍可补充检查命令。显式指定子配置，避免检查到仅含引用的入口。
  const command = framework === "vue" ? "vue-tsc" : "tsc";

  return `${command} --noEmit${path === "tsconfig.json" ? "" : ` -p ${path}`}`;
}

/** 仅为选中的工具规划配置文件和脚本。已有配置需要人工处理时，将原因记录到 warnings。 */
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

  /** 所有策略均保留同名脚本，只有命令不同才需要提示。 */
  function script(key: string, command: string): void {
    if (!Object.hasOwn(scripts, key)) {
      plan.scripts[key] = command;
    } else if (scripts[key] !== command) {
      plan.warnings.push(`已保留现有脚本 ${key}。`);
    }
  }

  /**
   * 若 package.json 已声明该工具的配置，直接保留。否则按候选文件名查找已有配置。
   * JS 配置可能执行任意代码，只比较文本，不动态导入或自动合并源码。
   */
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

      // 模板使用 ESM 语法。仅允许覆盖唯一且明确为 ESM 的文件，其他情况提供手动合并示例。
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

    // 只有旧版配置时，新增的 ESLint 10 脚本无法沿用原规则，因此连同配置一起跳过。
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

    // 仅在检测到 Tailwind CSS 时启用带类名排序插件的预设。
    const preset = `@mt-kit/prettier-config${tailwind ? "/default" : ""}`;

    moduleConfig("prettier", ".prettierrc.mjs", /^(?:prettier\.config\.[cm]?[jt]s|\.prettierrc(?:\.(?:[cm]?[jt]s|json5?|ya?ml|toml))?)$/u, `export { default } from "${preset}";\n`);

    // 同时选择 ESLint 时缩小 Prettier 的处理范围，避免两个工具重复格式化源码。
    const files = selected.includes("@mt-kit/eslint-config") ? "\"**/*.{json5,md,mdx,yaml,yml}\"" : ".";

    const command = `prettier ${files} "!**/{pnpm-lock.yaml,package-lock.json,npm-shrinkwrap.json}" --no-error-on-unmatched-pattern`;

    script("lint:prettier", `${command} --check`);
    script("lint:prettier:fix", `${command} --write`);
  }

  if (selected.includes("@mt-kit/stylelint-config")) {
    const suffix = framework === "vue" || framework === "react" ? `/${framework}` : "";

    // Vue 单文件组件的样式也需要检查，因此将 .vue 文件一并交给 Stylelint。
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
