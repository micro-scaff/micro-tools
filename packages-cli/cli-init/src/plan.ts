import semver from "semver";

import type {
  Catalog,
  Item
} from "./catalog";
import type {
  Project
} from "./detect";

type TVersions = Record<string, string>;

interface IDependencyPlan {
  dependencies: TVersions;
  devDependencies: TVersions;
  existing: string[];
  missing: Record<string, string[]>;
  blocked: string[];
  conflicts: string[];
  warnings: string[];
}

function defaults(project: Project, catalog: Catalog): string[] {
  return catalog.packages.filter(item => {
    return item.name !== project.name && item.group === "config"
    && (item.name !== "@mt-kit/ts-config" || project.typescript)
    && (item.name !== "@mt-kit/stylelint-config" || project.framework !== "node");
  }).map(item => {
    return item.name;
  });
}

function isDev(item: Item): boolean {
  return [
    "config",
    "tool",
    "external"
  ].includes(item.group);
}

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

  function current(name: string): string | undefined {
    return project.installed[name] ?? project.dependencies[name];
  }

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

  // Use the project's React major for react-dom and its type declarations.
  const reactVersion = current("react") ?? current("react-dom");

  const react = semver.minVersion(semver.validRange(reactVersion) ?? catalog.versions.react)?.major;

  const pairedVersion = semver.valid(reactVersion) ?? (react ? `^${react}.0.0` : ">=18");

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

    const visited = new Set<string>();

    function conflict(reason: string): void {
      blocked.add(name);
      conflicts.add(`${name} · ${reason}`);
    }

    function need(peer: string, range: string, dev: boolean): void {
      const declared = current(peer);

      const version = declared ?? dependencies[peer] ?? devDependencies[peer] ?? preferred(peer);

      if (!version) {
        conflict(`找不到 ${peer} 的建议版本，需要 ${range}`);

        return;
      }

      if (!semver.validRange(version)) {
        warnings.add(`${peer}@${version} 无法判断是否满足 ${range}，请手动核对。`);
      } else if (!semver.intersects(version, range)) {
        conflict(`需要 ${peer}@${range}，当前为 ${version}`);

        return;
      }

      if (!declared && !selected.includes(peer)) {
        const dependents = missing.get(peer) ?? new Set<string>();

        dependents.add(name);
        missing.set(peer, dependents);
      }

      add(peer, version, dev);
    }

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

    if (item.peers["react-router-dom"]) {
      need("react-dom", pairedVersion, false);
    }

    if (name === "@mt-kit/stylelint-config") {
      need("prettier", ">=3", true);
    }

    if (name === "@mt-kit/eslint-config" && current("typescript")) {
      need("typescript", ">=4.8.4 <6.1", true);
    }

    const installed = current(name);

    if (item.group === "config" && installed && semver.validRange(installed) && !semver.intersects(installed, item.version)) {
      conflict(`已有 ${current(name)}，生成的配置适用于 ${item.version}`);
    }
  }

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
