/**
 * 从工具仓库生成并加载 CLI 的可选包清单。
 * 规划依赖时，再将这里的推荐版本和约束与目标项目的实际依赖进行比对。
 */
import {
  getPackagesSync
} from "@manypkg/get-packages";
import {
  parse
} from "yaml";

import {
  existsSync,
  readFileSync
} from "node:fs";
import {
  join,
  relative,
  sep
} from "node:path";
import {
  fileURLToPath
} from "node:url";

type TVersions = Record<string, string>;

/** 键的顺序也是交互菜单的默认分组顺序，CLI 会根据项目框架调整展示顺序。 */
const groups = {
  config: "工程配置",
  vue: "Vue 组件、Hooks 和指令",
  react: "React 组件和 Hooks",
  common: "通用组件、样式、请求和工具",
  tool: "工程工具和类型",
  external: "其他开发工具（仅安装依赖）"
};

// 清单以工作区实际依赖为准，新包未翻译时使用自身描述。
const descriptions: TVersions = {
  "@mt-kit/conf": "配置常量和枚举值",
  "@mt-kit/components": "拖拽、提示层等 DOM 工具",
  "@mt-kit/env": "Storybook 通用配置",
  "@mt-kit/enum": "通用枚举",
  "@mt-kit/eslint-config": "检查代码规范",
  "@mt-kit/global-style": "全局主题样式",
  "@mt-kit/lit": "Lit 组件",
  "@mt-kit/react-ant-design-extra": "Ant Design 扩展组件",
  "@mt-kit/react-rc": "React 基础组件",
  "@mt-kit/skills": "为项目安装 MT Agent Skills 的命令行工具",
  "@mt-kit/style": "通用样式工具",
  "@mt-kit/stylelint-config": "检查样式规范",
  "@mt-kit/ts-config": "按项目类型选择 TypeScript 预设",
  "@mt-kit/types": "通用 TypeScript 类型",
  "@mt-kit/vite-plugins": "Vite 插件集合",
  "@mt-kit/vue-components": "Vue 3 组件",
  "@mt-kit/vue-config": "Vue 项目配置工具",
  "@mt-kit/vue-directives": "Vue 指令",
  "@mt-kit/vue-echarts": "ECharts 的 Vue 封装",
  "@mt-kit/vue-element-plus-extra": "Element Plus 扩展组件",
  "@mt-kit/vue-hooks": "Vue 组合式函数",
  "@changesets/cli": "管理版本和发布记录",
  "@commitlint/cli": "检查 Git 提交信息",
  "@commitlint/config-conventional": "提交信息的约定式规范",
  "@types/react": "React 类型声明",
  commitizen: "交互式填写提交信息",
  cspell: "检查拼写",
  "cz-git": "自定义 Commitizen 提交选项",
  depcheck: "检查缺失或未使用的依赖",
  eslint: "检查 JavaScript 和 TypeScript",
  husky: "管理 Git 钩子",
  "lint-staged": "对暂存文件运行检查",
  "markdownlint-cli2": "检查 Markdown",
  "npm-package-json-lint": "检查 package.json",
  "npm-package-json-lint-config-default": "package.json 默认检查规则",
  "only-allow": "限制可用的包管理器",
  prettier: "格式化代码",
  stylelint: "检查样式",
  typescript: "编译和检查 TypeScript"
};

type TGroup = keyof typeof groups;

/** 单个可选包的展示信息和依赖检查所需的约束。 */
interface IPackage {
  name: string;

  /** 写入目标项目时建议使用的版本范围。 */
  version: string;
  group: TGroup;
  description: string;

  /** 从 peerDependencies 中提取的必需对等依赖，由目标项目提供。 */
  peers: TVersions;

  /** 运行依赖中同属清单的工作区包，供规划阶段递归检查其版本约束。 */
  requires: string[];

  /** 来自 engines.node，用于检查运行 CLI 的 Node.js 版本。 */
  node?: string;
}

/** 可选包清单和补齐配套依赖时使用的默认版本表。 */
interface ICatalog {
  packages: IPackage[];
  versions: TVersions;
}

/** 构建清单所需的工作区包或第三方工具的 package.json 字段。 */
interface IManifest {
  name: string;
  version: string;
  description?: string;
  private?: boolean;
  bin?: unknown;
  engines?: {node?: string};
  dependencies?: TVersions;
  peerDependencies?: TVersions;
  peerDependenciesMeta?: Record<string, {optional?: boolean}>;
}

/** 按仓库顶层目录分组。未单独归类的目录中，带命令行入口的包归入工程工具。 */
function groupOf(pkg: IManifest, directory: string): TGroup {
  switch (directory) {
    case "packages-dev": {
      return "config";
    }
    case "packages-vue": {
      return "vue";
    }
    case "packages-react": {
      return "react";
    }
    case "packages-types":
    case "packages-envs":
    case "packages-vite-plugins": {
      return "tool";
    }
    default: {
      return pkg.bin ? "tool" : "common";
    }
  }
}

/** 从工具仓库生成清单，供本地运行和构建时写入 dist/catalog.json 共用。 */
function scanCatalog(root: string): ICatalog {
  const {
    catalog, catalogs
  } = parse(readFileSync(join(root, "pnpm-workspace.yaml"), "utf8"));

  // 排除私有包和初始化工具自身，剩余包名同时用于识别包之间的内部依赖。
  const workspace = getPackagesSync(root).packages.filter(({
    packageJson
  }) => {
    return !packageJson.private && packageJson.name !== "@mt-kit/cli-init";
  });

  const names = new Set(workspace.map(({
    packageJson
  }) => {
    return packageJson.name;
  }));

  const packages: IPackage[] = [];

  /** 将 catalog: 和 catalog:名称 展开为版本值，缺少映射时中止清单生成。 */
  const resolve = (name: string, range: string): string => {
    if (!range.startsWith("catalog:")) {
      return range;
    }

    const key = range.slice("catalog:".length);

    const value = key ? catalogs?.[key]?.[name] : catalog[name];

    if (!value) {
      throw new Error(`缺少 ${name} 的 ${range} 版本`);
    }

    return value;
  };

  /** 将工作区包和第三方工具转换为统一的清单条目。 */
  function add(pkg: IManifest, group: TGroup, version: string): void {
    const peers: TVersions = {};

    const required = Object.entries(pkg.peerDependencies ?? {});

    for (const [
      name,
      range
    ] of required) {

      // 可选的对等依赖缺失时无需补装，避免将其列为安装前提。
      if (!pkg.peerDependenciesMeta?.[name]?.optional) {
        peers[name] = resolve(name, range);
      }
    }

    packages.push({
      name: pkg.name,
      version,
      group,
      description: descriptions[pkg.name] ?? pkg.description ?? "",
      peers,
      requires: Object.keys(pkg.dependencies ?? {}).filter(name => {
        return names.has(name);
      }),
      node: pkg.engines?.node
    });
  }

  // 工作区包以自身版本生成兼容范围，目标项目无需支持 workspace: 协议。
  for (const {
    dir, packageJson: pkg
  } of workspace) {
    add(pkg, groupOf(pkg, relative(root, dir).split(sep)[0]), `^${pkg.version}`);
  }

  // 第三方工具来自仓库根项目的开发依赖，跳过已收录的内部包和工作区引用。
  const dev: TVersions = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).devDependencies;

  for (const [
    name,
    spec
  ] of Object.entries(dev)) {
    if (names.has(name) || spec.startsWith("workspace:")) {
      continue;
    }

    const path = join(root, "node_modules", name, "package.json");

    const version = resolve(name, spec);

    // 推荐版本沿用根项目的声明。已安装的包只提供描述、对等依赖和 Node.js 版本要求等信息。
    const pkg = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {
      name,
      version
    };

    add(pkg, "external", version);
  }

  packages.sort((a, b) => {
    return a.name.localeCompare(b.name);
  });

  return {
    packages,
    versions: catalog
  };
}

/**
 * 根据当前模块的位置识别源码仓库。本地开发时实时扫描，发布后读取随包附带的快照，
 * 避免把用户执行命令的工作目录误当作清单来源。
 */
function loadCatalog(): ICatalog {
  const root = fileURLToPath(new URL("../../../", import.meta.url));

  if (existsSync(join(root, "packages-cli/cli-init/src/catalog.ts")) && existsSync(join(root, "pnpm-workspace.yaml"))) {
    return scanCatalog(root);
  }

  return JSON.parse(readFileSync(new URL("catalog.json", import.meta.url), "utf8"));
}

export {
  groups, scanCatalog, loadCatalog
};
export type {
  ICatalog as Catalog, IPackage as Item
};
