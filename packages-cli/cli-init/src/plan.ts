/**
 * 根据项目现状和选包结果计算依赖变更。规划过程不写入 package.json，
 * 用户调整选择后可以基于同一份项目数据重新计算。
 */
import semver from "semver";

import type {
  Catalog,
  Item
} from "./catalog";
import type {
  Project
} from "./detect";

type TVersions = Record<string, string>;

/** 两张依赖表只包含待新增的声明，其余字段供 CLI 展示、筛选和判断能否继续。 */
interface IDependencyPlan {
  dependencies: TVersions;
  devDependencies: TVersions;

  /** 项目已声明的包，保留原来的版本和依赖分类。 */
  existing: string[];

  /** 按缺少的配套依赖反查需要它的已选包，例如 vue-router 对应 @mt-kit/vue-hooks。 */
  missing: Record<string, string[]>;

  /** 需要从选择中移除的包名，同一个包可能对应多条冲突原因。 */
  blocked: string[];

  /** 阻止写入的具体原因，包含已选包名以及未满足的要求。 */
  conflicts: string[];

  /** 无法自动判断的版本信息，提示用户核对，仍可继续生成计划。 */
  warnings: string[];
}

/**
 * 交互时作为预选项，非交互且未指定包时作为最终选择。
 * 默认只选工程配置并排除项目自身。JavaScript 项目跳过 TypeScript 配置，Node.js 项目跳过 Stylelint。
 */
function defaults(project: Project, catalog: Catalog): string[] {
  return catalog.packages.filter(item => {
    return item.name !== project.name && item.group === "config"
    && (item.name !== "@mt-kit/ts-config" || project.typescript)
    && (item.name !== "@mt-kit/stylelint-config" || project.framework !== "node");
  }).map(item => {
    return item.name;
  });
}

/** 配置和工具归入开发依赖。包在 peerDependencies 中声明的必需依赖沿用该包的分类。 */
function isDev(item: Item): boolean {
  return [
    "config",
    "tool",
    "external"
  ].includes(item.group);
}

/**
 * 先登记所有选中的包，再逐个检查 Node.js 版本、必需的对等依赖和框架配套工具。
 * 计划会保留有冲突的选项及原因，调用方应先解决冲突或移除对应选项后重新规划。
 *
 * @param project 目标项目的依赖声明、已安装版本和框架信息。
 * @param catalog 可选包的元数据和补齐依赖时使用的推荐版本。
 * @param selected 用户选择或默认选中的完整包名，不包含自动补齐的依赖。
 */
function planDependencies(project: Project, catalog: Catalog, selected: string[]): IDependencyPlan {
  const lookup = new Map(catalog.packages.map(item => {
    return [
      item.name,
      item
    ];
  }));

  const dependencies: TVersions = {};

  const devDependencies: TVersions = {};

  const conflicts = new Set<string>();

  const blocked = new Set<string>();

  const warnings = new Set<string>();

  const missing = new Map<string, Set<string>>();

  const existing = new Set<string>();

  /** 优先检查本地实际版本。项目尚未安装依赖时，退回到声明的版本范围。 */
  function current(name: string): string | undefined {
    return project.installed[name] ?? project.dependencies[name];
  }

  /**
   * 已声明的包只记录为复用。新增包同时被开发工具和业务代码需要时，运行依赖优先，
   * 以免生产环境跳过 devDependencies 后缺包。
   */
  function add(name: string, version: string, dev: boolean): void {
    if (Object.hasOwn(project.dependencies, name)) {
      existing.add(name);
    } else if (!dev) {
      Reflect.deleteProperty(devDependencies, name);
      dependencies[name] = version;
    } else if (!Object.hasOwn(dependencies, name)) {
      devDependencies[name] = version;
    }
  }

  // 优先从 react 推断主版本，其次参考 react-dom。只有范围时取满足它的最低版本，
  // 项目未提供有效范围时再参考清单，以便为 React 和类型声明选择匹配的版本。
  const reactVersion = current("react") ?? current("react-dom");

  const react = semver.minVersion(semver.validRange(reactVersion) ?? catalog.versions.react)?.major;

  // 为路由相关包检查 react-dom 时，已知精确版本就要求一致，否则按主版本约束。
  const pairedVersion = semver.valid(reactVersion) ?? (react ? `^${react}.0.0` : ">=18");

  /** React 相关包优先与项目对齐，其他包先查统一版本表，再查可选包自身的版本。 */
  function preferred(name: string): string | undefined {
    if ((name === "react-dom" || name === "react") && reactVersion && semver.validRange(reactVersion)) {
      return reactVersion;
    }

    if (react && [
      "@types/react",
      "@types/react-dom"
    ].includes(name)) {
      return `^${react}.0.0`;
    }

    return catalog.versions[name] ?? lookup.get(name)?.version;
  }

  const chosen: Item[] = [];

  // 如果用户同时选择了配置包和它需要的工具，先登记两者，避免把后选的工具列为缺失。
  for (const name of selected) {
    const item = lookup.get(name);

    if (!item) {
      throw new Error(`未知的包 ${name}，请使用 --list 查看可选包。`);
    }

    if (name === project.name) {
      throw new Error(`项目不能依赖自身 ${name}`);
    }

    chosen.push(item);
    add(name, item.group === "external" ? preferred(name) ?? item.version : item.version, isDev(item));
  }

  for (const item of chosen) {
    const {
      name
    } = item;

    // 每个已选包独立遍历，既能中止循环引用，也能把共享依赖的冲突归到所有受影响的选项。
    const visited = new Set<string>();

    /** 即使冲突来自间接依赖，交互菜单能跳过的也是当前选中的顶层包。 */
    function conflict(reason: string): void {
      blocked.add(name);
      conflicts.add(`${name} · ${reason}`);
    }

    /** 检查配套依赖能否满足要求，能补齐时同时记录待安装的版本和引入它的原因。 */
    function need(peer: string, range: string, dev: boolean): void {
      const declared = current(peer);

      // 先查项目已有版本，再查本轮计划，最后才使用清单推荐值，避免覆盖先前的选择。
      const version = declared ?? dependencies[peer] ?? devDependencies[peer] ?? preferred(peer);

      if (!version) {
        conflict(`找不到 ${peer} 的建议版本，需要 ${range}`);

        return;
      }

      // workspace: 等协议无法直接比较，留给用户核对。可解析的范围没有交集时才判定版本冲突。
      if (!semver.validRange(version)) {
        warnings.add(`${peer}@${version} 无法判断是否满足 ${range}，请手动核对。`);
      } else if (!semver.intersects(version, range)) {
        conflict(`需要 ${peer}@${range}，当前为 ${version}`);

        return;
      }

      // 多个包缺少同一依赖时，逐个记录它们的包名，便于用户拒绝补齐时一并跳过。
      if (!declared && !selected.includes(peer)) {
        const dependents = missing.get(peer) ?? new Set<string>();

        dependents.add(name);
        missing.set(peer, dependents);
      }

      add(peer, version, dev);
    }

    /**
     * 沿 requires 检查清单内的间接依赖。它们由包管理器随父包安装，
     * 这里只检查其 Node.js 和对等依赖要求，避免把整条依赖链都写成项目的直接依赖。
     */
    function check(pkg: Item): void {
      if (visited.has(pkg.name)) {
        return;
      }

      visited.add(pkg.name);

      if (pkg.node && !semver.satisfies(process.version, pkg.node)) {
        conflict(`${pkg.name} 需要 Node.js ${pkg.node}，当前为 ${process.version}`);
      }

      for (const [
        peer,
        range
      ] of Object.entries(pkg.peers)) {
        need(peer, range, isDev(pkg));
      }

      for (const child of pkg.requires) {
        const linked = lookup.get(child);

        if (linked) {
          check(linked);
        }
      }
    }

    check(item);

    // 同一套 TypeScript 预设面向多种框架，只补齐当前框架执行 typecheck 所需的工具或类型。
    if (name === "@mt-kit/ts-config") {
      const types = react ? `^${react}` : "*";

      const companions: Record<Project["framework"], TVersions> = {
        vue: {
          "vue-tsc": ">=2"
        },
        react: {
          "@types/react": types,
          "@types/react-dom": types
        },
        node: {
          "@types/node": "*"
        },
        base: {}
      };

      const required = Object.entries(companions[project.framework]);

      for (const [
        peer,
        version
      ] of required) {
        need(peer, version, true);
      }
    }

    // 路由库需要配套的 DOM 渲染器，即使所选包没有直接列出 react-dom 也要检查。
    if (item.peers["react-router-dom"]) {
      need("react-dom", pairedVersion, false);
    }

    // 样式预设启用了 stylelint-prettier，需要项目提供兼容的 Prettier。
    if (name === "@mt-kit/stylelint-config") {
      need("prettier", ">=3", true);
    }

    // 仅当项目已声明 TypeScript 时检查其兼容范围，避免仅为 ESLint 引入 TypeScript。
    if (name === "@mt-kit/eslint-config" && current("typescript")) {
      need("typescript", ">=4.8.4 <6.1", true);
    }

    const installed = current(name);

    // 配置模板按清单中的版本生成。已有版本与模板不兼容时阻止写入，保留项目原有声明。
    if (item.group === "config" && installed && semver.validRange(installed) && !semver.intersects(installed, item.version)) {
      conflict(`已有 ${current(name)}，生成的配置适用于 ${item.version}`);
    }
  }

  // 将用于去重的 Map 和 Set 转成普通对象和数组，供 CLI 直接遍历或输出 JSON。
  return {
    dependencies,
    devDependencies,
    existing: [
      ...existing
    ],
    missing: Object.fromEntries(Array.from(missing, ([
      key,
      names
    ]) => {
      return [
        key,
        [
          ...names
        ]
      ];
    })),
    blocked: [
      ...blocked
    ],
    conflicts: [
      ...conflicts
    ],
    warnings: [
      ...warnings
    ]
  };
}

export {
  defaults, planDependencies
};
