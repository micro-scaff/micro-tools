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

interface IPackage {
  name: string;
  version: string;
  group: TGroup;
  description: string;
  peers: TVersions;
  requires: string[];
  node?: string;
}

interface ICatalog {
  packages: IPackage[];
  versions: TVersions;
}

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

function scanCatalog(root: string): ICatalog {
  const {
    catalog, catalogs
  } = parse(readFileSync(join(root, "pnpm-workspace.yaml"), "utf8"));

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

  function add(pkg: IManifest, group: TGroup, version: string): void {
    const peers: TVersions = {};

    const required = Object.entries(pkg.peerDependencies ?? {});

    for (const [
      name,
      range
    ] of required) {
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

  for (const {
    dir, packageJson: pkg
  } of workspace) {
    add(pkg, groupOf(pkg, relative(root, dir).split(sep)[0]), `^${pkg.version}`);
  }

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

// Published copies carry the same inventory, without depending on the consumer's workspace.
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
