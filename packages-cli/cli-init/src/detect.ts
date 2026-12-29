/**
 * 只读探测目标项目。先确定可修改的包和安装目录，再收集依赖版本与框架特征，
 * 供 CLI 展示项目情况、预选配置和检查兼容性。
 */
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

/** 交互列表中的一个候选项目，cwd 指向包含该项目 package.json 的实际目录。 */
interface ITarget {
  cwd: string;
  name: string;
}

/** 依赖和脚本取自目标包，工作区根目录提供共享的版本声明和包管理器信息。 */
interface IProject extends ITarget {

  /** 执行安装、查找锁文件的目录。独立项目中与 cwd 相同。 */
  root: string;
  manager: "pnpm" | "npm" | "yarn" | "bun";
  framework: "vue" | "react" | "node" | "base";
  typescript: boolean;
  tailwind: boolean;
  next: boolean;

  /** 合并各类直接依赖后的声明值，能解析的 catalog: 引用已替换为版本范围。 */
  dependencies: TVersions;

  /** 仅记录从本地 node_modules 读到的版本，缺失时由规划阶段回退到声明值。 */
  installed: TVersions;
  scripts: TVersions;
  warnings: string[];
}

/** 工作区共享的默认版本表和具名版本表。 */
interface ICatalogs {
  catalog?: TVersions;
  catalogs?: Record<string, TVersions>;
}

/** 仅描述探测时需要读取的 package.json 字段。 */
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

/** 区分当前目标、可选子包和安装根目录，供列举项目与探测详情共用。 */
interface ILocation {
  target: ITarget;
  pkg: IManifest;
  children: ITarget[];
  root: string;
}

/** 读取 JSON 清单并检查顶层结构，避免把数组或空值当作项目对象。 */
function manifest(dir: string): IManifest {
  const file = join(dir, "package.json");

  const data = JSON.parse(readFileSync(file, "utf8"));

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error(`无效的 ${file}`);
  }

  return data;
}

/** 补齐 pnpm 递归匹配范围内、被 manypkg 遗漏的起始目录本身。 */
function directMembers(root: string): string[] {
  const file = join(root, "pnpm-workspace.yaml");

  const patterns: string[] = parse(readFileSync(file, "utf8"))?.packages ?? [];

  const matches: string[] = [];

  const exclude = [
    "**/node_modules/**"
  ];

  // 例如 packages*/** 也可以匹配 packages-utils 本身，需额外查找 packages*/package.json。
  // 沿用工作区的排除规则，跳过包含上级路径标记的递归模式。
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

/** 从显式指定的项目目录定位工作区，避免误把上级项目当作修改目标。 */
async function locate(dir: string): Promise<ILocation> {
  const cwd = realpathSync(dir);

  // 先解析目录链接，再检查路径和清单本身，拒绝 node_modules 内的包及符号链接清单。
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

    // 当前包既无名称也无工作区声明时，允许按独立项目继续，以目录名展示。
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

  // 按目录去重，保留 manypkg 已读到的包名，补充项等到列举子包时再读取名称。
  if (workspace?.tool.type === "pnpm") {
    for (const path of directMembers(root)) {
      if (!members.has(path)) {
        members.set(path, undefined);
      }
    }
  }

  const children: ITarget[] = [];

  // 只有从工作区根目录启动时才列举子包。指定子包路径时不展示兄弟项目。
  if (root === cwd) {
    for (const [
      path,
      name
    ] of members) {

      // 限定在根目录下，跳过依赖目录、含符号链接的路径和非常规清单文件。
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

    // 位于工作区目录树内但未被声明为成员的项目，仍在自己的目录安装依赖。
    root: members.has(cwd) ? root : cwd
  };
}

/** 目标列表始终以指定项目开头，随后列出可选的工作区成员。 */
async function targets(cwd: string): Promise<ITarget[]> {
  const {
    target, children
  } = await locate(cwd);

  return [
    target,
    ...children
  ];
}

/** 未指定包管理器时按键的顺序匹配锁文件，写入阶段也用此表确定备份范围。 */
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

/** 优先采用可识别的 packageManager，其次检查安装根目录的锁文件。 */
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

  // 没有明确声明和锁文件时，带 pnpm 工作区文件的项目使用 pnpm，其余默认 npm。
  const selected = declared ?? found[0] ?? (existsSync(join(root, "pnpm-workspace.yaml")) ? "pnpm" : "npm");

  // 未识别的声明或其他管理器的锁文件只产生提示，保留上面的选择。
  if ((field && !declared) || found.some(name => {
    return name !== selected;
  })) {
    warnings.push(`packageManager 或锁文件不一致，将使用 ${selected}。`);
  }

  return selected;
}

/** 展开目标包的直接依赖声明，只借用工作区的版本表，不合并根项目的依赖。 */
function declarations(pkg: IManifest, workspace: IManifest, root: string, warnings: string[]): TVersions {

  // 同名声明由后面的字段覆盖，optionalDependencies 的优先级最高。
  const dependencies = {
    ...pkg.peerDependencies,
    ...pkg.devDependencies,
    ...pkg.dependencies,
    ...pkg.optionalDependencies
  };

  const file = join(root, "pnpm-workspace.yaml");

  // 优先读取 pnpm-workspace.yaml。该文件不存在时，选用对象形式的 workspaces 或清单顶层。
  const defaults = Array.isArray(workspace.workspaces) ? workspace : workspace.workspaces ?? workspace;

  const catalogs: ICatalogs = existsSync(file) ? parse(readFileSync(file, "utf8")) ?? {} : defaults;

  for (const [
    name,
    spec
  ] of Object.entries(dependencies)) {

    // 包名随后会用于拼接本地文件路径，只接受普通包名或 @scope/name 形式。
    if (!(/^(?:@[\w~-][\w.~-]*\/)?[\w~-][\w.~-]*$/u).test(name) || typeof spec !== "string") {
      throw new Error(`无效的依赖声明：${name}`);
    }

    if (spec.startsWith("catalog:")) {

      // catalog: 和 catalog:default 共用默认表。解析失败时保留原声明供用户核对。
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

/** 直接读取清单，无需执行依赖代码，也兼容 exports 未公开 package.json 的包。 */
function installedVersions(cwd: string, root: string, names: string[], warnings: string[]): TVersions {
  const installed: TVersions = {};

  const modules = [
    join(cwd, "node_modules")
  ];

  // 从近到远查找，优先采用子包自己的安装版本，也能识别提升到工作区根目录的依赖。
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

/** 汇总目标项目的信息。通过依赖声明和顶层文件名推断技术栈，尚未安装依赖时也可使用。 */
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

  // 前端框架特征优先于 Node.js 特征。两种前端框架并存时先选 React，并提示用户确认。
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

    // 先查目标包的声明，缺失时才读取工作区根项目的声明。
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
