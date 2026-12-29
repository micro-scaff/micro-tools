import {
  cancel,
  confirm,
  intro,
  isCancel,
  log,
  multiselect,
  outro,
  select
} from "@clack/prompts";
import {
  cac
} from "cac";

import {
  existsSync
} from "node:fs";
import {
  join
} from "node:path";

import {
  applyPlan
} from "./apply";
import {
  groups,
  loadCatalog
} from "./catalog";
import {
  planConfigs
} from "./configs";
import {
  detect,
  targets
} from "./detect";
import {
  defaults,
  planDependencies
} from "./plan";

type TProject = Awaited<ReturnType<typeof detect>>;
type TCatalog = ReturnType<typeof loadCatalog>;
type TStrategy = "skip" | "merge" | "overwrite";
interface IOptions {
  dryRun?: boolean;
  list?: boolean;
  json?: boolean;
  yes?: boolean;
  packages?: string;
  framework?: TProject["framework"];
  strategy?: TStrategy;
}

const frameworks = {
  vue: "Vue",
  react: "React",
  node: "Node.js",
  base: "通用 Web"
};

const cancelled = Symbol("cancelled");

function answer<T>(value: T | symbol): T {
  if (isCancel(value)) {
    throw cancelled;
  }

  return value;
}

function describe(project: TProject): string {
  return [
    project.name,
    project.manager,
    project.next && project.framework === "react" ? "Next.js" : frameworks[project.framework],
    project.typescript ? "TypeScript" : "JavaScript",
    project.tailwind && "Tailwind CSS",
    `已扫描 ${Object.keys(project.dependencies).length} 个直接依赖`
  ].filter(Boolean).join(" · ");
}

function versions(entries: Record<string, string>): string {
  return Object.entries(entries).map(([
    key,
    value
  ]) => {
    return `${key}@${value}`;
  }).join("、");
}

async function choosePackages(project: TProject, catalog: TCatalog): Promise<string[]> {
  const initial = defaults(project, catalog);

  const chosen: string[] = [];

  const order = Object.keys(groups) as (keyof typeof groups)[];

  if (project.framework === "react") {
    order.splice(1, 2, "react", "vue");
  }

  for (const group of order) {
    const items = catalog.packages.filter(item => {
      return item.group === group && item.name !== project.name;
    });

    if (items.length === 0) {
      continue;
    }

    const primary = group === project.framework;

    const options = items.map(item => {
      const version = project.installed[item.name] ?? project.dependencies[item.name];

      const peers = Object.keys(item.peers).join("、");

      return {
        value: item.name,
        label: item.name + (version ? `（已有 ${version}）` : ""),
        hint: [
          item.description,
          peers && `需要 ${peers}`
        ].filter(Boolean).join(" · ")
      };
    });

    // 各组共用同一终端，依次等待用户确认。
    // eslint-disable-next-line no-await-in-loop
    const values = await multiselect({
      message: `${groups[group] + (primary ? "（当前框架）" : "")} · 空格选择，回车继续`,
      options,
      initialValues: items.filter(item => {
        return initial.includes(item.name);
      }).map(item => {
        return item.name;
      }),
      required: false,
      maxItems: 9
    });

    chosen.push(...answer(values));
  }

  return chosen;
}

async function initialize(dir: string, options: IOptions): Promise<void> {
  const dryRun = options.dryRun || options.json;

  const interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY && !options.yes && !options.list && !options.json);

  if (options.framework && !Object.hasOwn(frameworks, options.framework)) {
    throw new Error("--framework 仅支持 vue、react、node、base");
  }

  if (options.strategy && ![
    "skip",
    "merge",
    "overwrite"
  ].includes(options.strategy)) {
    throw new Error("--strategy 仅支持 skip、merge、overwrite");
  }

  if (!interactive && !options.yes && !options.list && !dryRun) {
    throw new Error("非交互式执行请先使用 --dry-run 预览，写入时请加 --yes。");
  }

  let cwd = dir;

  if (interactive) {
    intro("MT Kit · 初始化已有项目");
    const projects = await targets(dir);

    if (projects.length > 1) {
      cwd = answer(await select({
        message: "选择要修改的工作区项目",
        options: projects.map(item => {
          return {
            value: item.cwd,
            label: item.name,
            hint: item.cwd
          };
        }),
        maxItems: 10
      }));
    }
  }

  const project = await detect(cwd);

  const catalog = loadCatalog();

  if (options.framework) {
    project.framework = options.framework;
  }

  if (!options.json) {
    console.info(`${describe(project)}\n${project.cwd}`);
  }

  if (options.list) {
    if (options.json) {
      console.info(JSON.stringify({
        project,
        packages: catalog.packages
      }, null, 2));
    } else {
      console.info(`项目声明的依赖\n${versions(project.dependencies) || "无"}`);

      if (Object.keys(project.installed).length > 0) {
        console.info(`本地已安装\n${versions(project.installed)}`);
      }

      for (const item of catalog.packages) {
        console.info(`[${groups[item.group]}] ${item.name}@${item.version}  ${item.description}`);
      }

      for (const warning of project.warnings) {
        console.warn(warning);
      }
    }

    return;
  }

  if (interactive && !options.framework) {
    project.framework = answer(await select({
      message: "确认项目框架",
      initialValue: project.framework,
      options: Object.entries(frameworks).map(([
        value,
        label
      ]) => {
        return {
          value: value as TProject["framework"],
          label
        };
      })
    }));
  }

  let selected: string[];

  if (options.packages === undefined) {
    selected = interactive ? await choosePackages(project, catalog) : defaults(project, catalog);
  } else {
    if (typeof options.packages !== "string" || !options.packages.trim()) {
      throw new Error("--packages 需要逗号分隔的包名");
    }

    selected = [
      ...new Set(options.packages.split(",").map(name => {
        return name.trim();
      }))
    ];
  }

  let deps = planDependencies(project, catalog, selected);

  if (interactive && deps.conflicts.length > 0) {
    log.warn(deps.conflicts.join("\n"));

    if (!answer(await confirm({
      message: "跳过不兼容的包并继续？",
      active: "是",
      inactive: "否",
      initialValue: true
    }))) {
      throw cancelled;
    }

    selected = selected.filter(name => {
      return !deps.blocked.includes(name);
    });
    deps = planDependencies(project, catalog, selected);
  }

  if (interactive && Object.keys(deps.missing).length > 0) {
    const missing = Object.entries(deps.missing);

    log.info(missing.map(([
      key,
      names
    ]) => {
      return `${key} ← ${names.join("、")}`;
    }).join("\n"));

    if (!answer(await confirm({
      message: "自动补齐以上依赖？选择否将跳过需要它们的包。",
      active: "是",
      inactive: "否",
      initialValue: true
    }))) {
      const skip = new Set(Object.values(deps.missing).flat());

      selected = selected.filter(name => {
        return !skip.has(name);
      });
      deps = planDependencies(project, catalog, selected);
    }
  }

  let strategy = options.strategy ?? "skip";

  let config = planConfigs({
    ...project,
    selected,
    strategy
  });

  if (interactive && !options.strategy && config.warnings.length > 0) {
    log.warn(config.warnings.join("\n"));
    strategy = answer(await select<TStrategy>({
      message: "如何处理已有配置？所有模式均保留同名脚本",
      options: [
        {
          value: "skip",
          label: "保留原文件"
        },
        {
          value: "merge",
          label: "合并 TypeScript 配置，保留 JS 配置"
        },
        {
          value: "overwrite",
          label: "备份后覆盖可识别的 ESM 和 TypeScript 配置"
        }
      ]
    }));
    config = planConfigs({
      ...project,
      selected,
      strategy
    });
  }

  const {
    root, manager
  } = project;

  const plan = {
    cwd: project.cwd,
    root,
    manager,
    selected,
    strategy,
    ...deps,
    ...config,
    warnings: [
      ...project.warnings,
      ...deps.warnings,
      ...config.warnings
    ]
  };

  if (options.json) {
    console.info(JSON.stringify({
      project,
      plan
    }, null, 2));
  } else {
    console.info(`已选包  ${selected.join("、") || "无"}`);

    if (deps.existing.length > 0) {
      console.info(`复用已有依赖  ${deps.existing.join("、")}`);
    }

    if (Object.keys(plan.dependencies).length > 0) {
      console.info(`新增运行依赖  ${versions(plan.dependencies)}`);
    }

    if (Object.keys(plan.devDependencies).length > 0) {
      console.info(`新增开发依赖  ${versions(plan.devDependencies)}`);
    }

    for (const {
      path
    } of plan.files) {
      console.info((existsSync(join(plan.cwd, path)) ? "修改  " : "创建  ") + path);
    }

    for (const [
      key,
      command
    ] of Object.entries(plan.scripts)) {
      console.info(`新增脚本  ${key} → ${command}`);
    }

    for (const warning of plan.warnings) {
      console.warn(warning);
    }

    for (const reason of deps.conflicts) {
      console.error(reason);
    }
  }

  if (deps.conflicts.length > 0) {
    if (!options.json) {
      console.error("存在不兼容的版本，未写入任何文件。");
    }

    process.exitCode = 1;

    return;
  }

  if (dryRun) {
    if (!options.json) {
      console.info("仅预览，未写入文件或安装依赖。");
    }

    return;
  }

  const install = Object.keys(plan.dependencies).length + Object.keys(plan.devDependencies).length;

  if (!install && plan.files.length === 0 && Object.keys(plan.scripts).length === 0) {
    console.info("无需修改。");

    return;
  }

  if (install) {
    console.info(`将在 ${root} 执行 ${manager} install`);
  }

  if (!options.yes && !answer(await confirm({
    message: "应用以上变更？",
    active: "是",
    inactive: "否",
    initialValue: false
  }))) {
    throw cancelled;
  }

  const result = await applyPlan(plan);

  if (result.backup) {
    console.info(`原文件已备份到 ${result.backup}`);
  }

  outro("项目配置完成");
}

async function run(argv: string[]): Promise<void> {
  const cli = cac("mt-cli-init");

  cli.command("[dir]", "为已有项目安装开发配置、组件、Hooks 和工具").
      option("--list", "列出所有可选包和项目依赖").
      option("--packages <names>", "仅选择指定包，多个完整包名用逗号分隔").
      option("--framework <name>", "指定 vue、react、node 或 base").
      option("--strategy <mode>", "处理已有配置，支持 skip、merge、overwrite").
      option("--dry-run", "只预览变更").
      option("--json", "只读，输出 JSON 格式的清单或变更计划").
      option("-y, --yes", "跳过交互，按默认或指定选项执行").
      action((dir: string | undefined, options: IOptions) => {
        return initialize(dir ?? process.cwd(), options);
      });

  cli.help();
  const parsed = cli.parse(argv, {
    run: false
  });

  if (parsed.options.help) {
    return;
  }

  if (parsed.args.length > 1) {
    throw new Error("请指定一个项目目录");
  }

  try {
    await cli.runMatchedCommand();
  } catch (error) {
    if (error !== cancelled) {
      throw error;
    }

    cancel("已取消，未写入项目。");
  }
}

export { run };
