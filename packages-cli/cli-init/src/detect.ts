import {
  getPackages,
  PackageJsonMissingNameError
} from "@manypkg/get-packages";
import {
  parse
} from "yaml";

import {
  existsSync,
  globSync,
  lstatSync,
  readdirSync,
  readFileSync,
  realpathSync
} from "node:fs";
import {
  basename,
  dirname,
  join,
  sep
} from "node:path";

type TVersions = Record<string, string>;

interface ITarget {
  cwd: string;
  name: string;
}

interface IProject extends ITarget {
  root: string;
  manager: "pnpm" | "npm" | "yarn" | "bun";
  framework: "vue" | "react" | "node" | "base";
  typescript: boolean;
  tailwind: boolean;
  next: boolean;
  dependencies: TVersions;
  installed: TVersions;
  scripts: TVersions;
  warnings: string[];
}

interface ICatalogs {
  catalog?: TVersions;
  catalogs?: Record<string, TVersions>;
}

interface IManifest extends ICatalogs {
  name?: string;
  version?: string;
  packageManager?: string;
  workspaces?: ICatalogs | string[];
  bin?: unknown;
  dependencies?: TVersions;
  devDependencies?: TVersions;
  peerDependencies?: TVersions;
  optionalDependencies?: TVersions;
  scripts?: TVersions;
}

interface ILocation {
  target: ITarget;
  pkg: IManifest;
  children: ITarget[];
  root: string;
}

function manifest(dir: string): IManifest {
  const file = join(dir, "package.json");

  const data = JSON.parse(readFileSync(file, "utf8"));

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error(`无效的 ${file}`);
  }

  return data;
}

// pnpm 的 packages*/** 也包含 packages-utils 本身，manypkg 仅返回其下一级及更深的包。
function directMembers(root: string): string[] {
  const file = join(root, "pnpm-workspace.yaml");

  const patterns: string[] = parse(readFileSync(file, "utf8"))?.packages ?? [];

  const matches: string[] = [];

  const exclude = [
    "**/node_modules/**"
  ];

  for (const pattern of patterns) {
    if (pattern.startsWith("!")) {
      exclude.push(pattern.slice(1));
    } else if (pattern.endsWith("/**") && !pattern.includes("..")) {
      matches.push(pattern.replace(/\*\*$/u, "package.json"));
    }
  }

  if (matches.length === 0) {
    return [];
  }

  return globSync(matches, {
    cwd: root,
    exclude
  }).map(path => {
    return dirname(join(root, path));
  });
}

async function locate(dir: string): Promise<ILocation> {
  const cwd = realpathSync(dir);

  // 从 src 等目录误调用时，不能回退到上级项目。
  if (cwd.split(sep).includes("node_modules") || !lstatSync(join(cwd, "package.json"), {
    throwIfNoEntry: false
  })?.isFile()) {
    throw new Error(`请指定含有独立 package.json 的项目目录：${cwd}`);
  }

  const pkg = manifest(cwd);

  const target = {
    cwd,
    name: pkg.name || basename(cwd)
  };

  const workspace = await getPackages(cwd).catch(error => {
    if (error instanceof PackageJsonMissingNameError && !pkg.name && !pkg.workspaces && !existsSync(join(cwd, "pnpm-workspace.yaml"))) {
      return undefined;
    }

    throw error;
  });

  const root = workspace?.rootDir ?? cwd;

  const members = new Map<string, string | undefined>(workspace?.packages.map(member => {
    return [
      member.dir,
      member.packageJson.name
    ];
  }));

  if (workspace?.tool.type === "pnpm") {
    for (const path of directMembers(root)) {
      if (!members.has(path)) {
        members.set(path, undefined);
      }
    }
  }

  const children: ITarget[] = [];

  if (root === cwd) {
    for (const [
      path,
      name
    ] of members) {
      if (path.startsWith(root + sep) && !path.split(sep).includes("node_modules") &&
          realpathSync(path) === path && lstatSync(join(path, "package.json")).isFile()) {
        children.push({
          cwd: path,
          name: name ?? manifest(path).name ?? basename(path)
        });
      }
    }
  }

  return {
    target,
    pkg,
    children,
    root: members.has(cwd) ? root : cwd
  };
}

async function targets(cwd: string): Promise<ITarget[]> {
  const {
    target, children
  } = await locate(cwd);

  return [
    target,
    ...children
  ];
}

const locks: Record<IProject["manager"], string[]> = {
  pnpm: [
    "pnpm-lock.yaml"
  ],
  yarn: [
    "yarn.lock"
  ],
  bun: [
    "bun.lock",
    "bun.lockb"
  ],
  npm: [
    "package-lock.json",
    "npm-shrinkwrap.json"
  ]
};

function manager(root: string, field: string | undefined, warnings: string[]): IProject["manager"] {
  const managers = Object.keys(locks) as IProject["manager"][];

  const declared = managers.find(name => {
    return field?.split("@", 1)[0] === name;
  });

  const found = managers.filter(name => {
    return locks[name].some(file => {
      return existsSync(join(root, file));
    });
  });

  const selected = declared ?? found[0] ?? (existsSync(join(root, "pnpm-workspace.yaml")) ? "pnpm" : "npm");

  if ((field && !declared) || found.some(name => {
    return name !== selected;
  })) {
    warnings.push(`packageManager 或锁文件不一致，将使用 ${selected}。`);
  }

  return selected;
}

function declarations(pkg: IManifest, workspace: IManifest, root: string, warnings: string[]): TVersions {
  const dependencies = {
    ...pkg.peerDependencies,
    ...pkg.devDependencies,
    ...pkg.dependencies,
    ...pkg.optionalDependencies
  };

  const file = join(root, "pnpm-workspace.yaml");

  const defaults = Array.isArray(workspace.workspaces) ? workspace : workspace.workspaces ?? workspace;

  const catalogs: ICatalogs = existsSync(file) ? parse(readFileSync(file, "utf8")) ?? {} : defaults;

  for (const [
    name,
    spec
  ] of Object.entries(dependencies)) {
    if (!(/^(?:@[\w~-][\w.~-]*\/)?[\w~-][\w.~-]*$/u).test(name) || typeof spec !== "string") {
      throw new Error(`无效的依赖声明：${name}`);
    }

    if (spec.startsWith("catalog:")) {
      const key = spec.slice("catalog:".length) || "default";

      const version = key === "default" ? catalogs.catalog?.[name] ?? catalogs.catalogs?.default?.[name] : catalogs.catalogs?.[key]?.[name];

      if (typeof version === "string") {
        dependencies[name] = version;
      } else {
        warnings.push(`无法解析 ${name} 的 ${spec} 版本。`);
      }
    }
  }

  return dependencies;
}

// 直接读取清单，兼容 exports 未导出 package.json 的包，避免执行项目代码。
function installedVersions(cwd: string, root: string, names: string[], warnings: string[]): TVersions {
  const installed: TVersions = {};

  const modules = [
    join(cwd, "node_modules")
  ];

  for (let dir = cwd; dir !== root && dirname(dir) !== dir; dir = dirname(dir)) {
    modules.push(join(dirname(dir), "node_modules"));
  }

  for (const name of names) {
    const path = modules.find(base => {
      return existsSync(join(base, name, "package.json"));
    });

    if (!path) {
      continue;
    }

    try {
      const {
        version
      } = manifest(join(path, name));

      if (typeof version === "string") {
        installed[name] = version;
      }
    } catch {
      warnings.push(`无法读取 ${name} 的已安装版本。`);
    }
  }

  return installed;
}

async function detect(dir: string): Promise<IProject> {
  const {
    target, root, pkg
  } = await locate(dir);

  const {
    cwd
  } = target;

  const workspace = root === cwd ? pkg : manifest(root);

  const warnings: string[] = [];

  const dependencies = declarations(pkg, workspace, root, warnings);

  const installed = installedVersions(cwd, root, Object.keys(dependencies), warnings);

  const files = readdirSync(cwd);

  const has = (...names: string[]): boolean => {
    return names.some(name => {
      return Object.hasOwn(dependencies, name);
    });
  };

  const next = has("next");

  const react = next || has("react", "react-dom", "@vitejs/plugin-react", "@vitejs/plugin-react-swc");

  const vue = has("vue", "nuxt", "@vitejs/plugin-vue", "@vue/cli-service");

  const node = pkg.bin || has("express", "koa", "fastify", "@nestjs/core", "hono");

  let framework: IProject["framework"] = node ? "node" : "base";

  if (react || vue) {
    framework = react ? "react" : "vue";
  }

  if (vue && react) {
    warnings.push("同时检测到 Vue 和 React，请确认项目框架。");
  }

  return {
    ...target,
    root,
    manager: manager(root, pkg.packageManager ?? workspace.packageManager, warnings),
    framework,
    typescript: has("typescript", "vue-tsc") || files.some(name => {
      return (/^tsconfig(?:\..+)?\.json$/u).test(name);
    }),
    tailwind: has("tailwindcss", "@tailwindcss/vite", "@tailwindcss/postcss") || files.some(name => {
      return (/^tailwind\.config\.[cm]?[jt]s$/u).test(name);
    }),
    next,
    dependencies,
    installed,
    scripts: pkg.scripts ?? {},
    warnings
  };
}

export {
  detect,
  locks,
  targets
};
export type {
  IProject as Project,
  ITarget as Target
};
