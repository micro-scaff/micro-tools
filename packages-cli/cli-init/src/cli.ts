/**
 * 处理命令行参数和终端交互。交互模式和脚本模式共用同一套规划逻辑，
 * 选包、处理冲突和预览都在写入前完成。
 */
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

/** cac 解析后的命令行选项。未指定的包、框架和配置策略由交互选择或默认规则决定。 */
interface IOptions {
  dryRun?: boolean;
  list?: boolean;
  json?: boolean;
  yes?: boolean;
  packages?: string;
  framework?: TProject["framework"];
  strategy?: TStrategy;
}

/** 键用于校验 --framework，值用于项目摘要和框架选择菜单。 */
const frameworks = {
  vue: "Vue",
  react: "React",
  node: "Node.js",
  base: "通用 Web"
};

// 由 run 统一处理用户取消，避免把它当成命令执行失败。
const cancelled = Symbol("cancelled");

/** 将提示组件的取消信号转成统一标记。确认框返回的 false 仍由各步骤自行处理。 */
function answer<T>(value: T | symbol): T {
  if (isCancel(value)) {
    throw cancelled;
  }

  return value;
}

/** 生成项目摘要。仅当框架为 React 且项目声明了 next 时，才将框架显示为 Next.js。 */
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

/** 将依赖表格式化为终端清单，保留原始版本号或版本范围。 */
function versions(entries: Record<string, string>): string {
  return Object.entries(entries).map(([
    key,
    value
  ]) => {
    return `${key}@${value}`;
  }).join("、");
}

/**
 * 按分组收集用户实际勾选的包。默认配置仅用于预选，用户可以清空任意一组。
 * 提示中只列出各包直接声明的必需对等依赖，完整的依赖检查交给 planDependencies。
 */
async function choosePackages(project: TProject, catalog: TCatalog): Promise<string[]> {
  const initial = defaults(project, catalog);

  const chosen: string[] = [];

  const order = Object.keys(groups) as (keyof typeof groups)[];

  // 分组默认按工程配置、Vue、React 排列。优先展示当前框架，同时保留另一组供选择。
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

    // 与版本检查使用相同的优先级，尚未安装时也能展示 package.json 中的声明。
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

/**
 * 根据目标目录生成并展示变更计划。每次调整选包或配置策略，都重新计算受影响的计划，
 * 使最终预览和传给 applyPlan 的内容一致。
 */
async function initialize(dir: string, options: IOptions): Promise<void> {
  const dryRun = options.dryRun || options.json;

  // --dry-run 允许交互选包。--json 始终只读且关闭提示，方便调用方直接解析标准输出。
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

  // 标准输入或输出未连接终端时无法交互确认，只有显式传入 --yes 才允许写入。
  if (!interactive && !options.yes && !options.list && !dryRun) {
    throw new Error("非交互式执行请先使用 --dry-run 预览，写入时请加 --yes。");
  }

  let cwd = dir;

  // 从工作区根目录交互启动时可切换到子包。脚本模式始终使用传入的目录。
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

  // 仅覆盖框架选择，TypeScript、Tailwind 等特征仍取自目标项目。
  if (options.framework) {
    project.framework = options.framework;
  }

  if (!options.json) {
    console.info(`${describe(project)}\n${project.cwd}`);
  }

  // --list 到此结束。与 --json 组合时返回项目和可选包，跳过后续选包和规划。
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

  // --packages 完整替代默认选择。按首次出现的顺序去重，包名合法性由依赖规划统一检查。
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

  // 先处理版本冲突，以免用户跳过某个包后，还被询问是否安装它独有的配套依赖。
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

    // 移除冲突包后从头计算，保留其他包仍然需要的共享依赖。
    selected = selected.filter(name => {
      return !deps.blocked.includes(name);
    });
    deps = planDependencies(project, catalog, selected);
  }

  // 计划已包含可自动补齐的依赖。交互时按「缺少的依赖 ← 需要它的已选包」展示原因。
  if (interactive && Object.keys(deps.missing).length > 0) {
    const missing = Object.entries(deps.missing);

    log.info(missing.map(([
      key,
      names
    ]) => {
      return `${key} ← ${names.join("、")}`;
    }).join("\n"));

    // 若用户拒绝补齐，利用 missing 反查并跳过所有需要这些依赖的已选包。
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

  // 未指定策略时先按保留原文件的方式试算。只有产生警告时才需要交互选择处理方式。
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

  // 两份计划都有 warnings，展开后需显式合并，保留项目检测、依赖和配置三个阶段的提示。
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

  // 先输出计划，再以非零状态报告冲突。即使是只读预览，调用方也能据此判断计划能否执行。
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

  // 只有新增依赖才需要安装。单独新增脚本或配置文件也需要确认并写入。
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

  // 到这里才会修改目标项目。工作区子包的配置写入 cwd，安装命令则在 root 执行。
  const result = await applyPlan(plan);

  if (result.backup) {
    console.info(`原文件已备份到 ${result.backup}`);
  }

  outro("项目配置完成");
}

/**
 * 接收完整的 process.argv，注册并执行默认命令。
 * 用户主动取消时正常结束，其他异常交给 bin/index.mjs 输出并设置退出码。
 */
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

  // 先解析再执行，便于提前处理帮助和多余的位置参数，并等待异步命令完成。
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
