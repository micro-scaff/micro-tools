# @mt-kit/cli-init

为已有项目安装共享配置、组件、Hooks 和工具。目标目录必须包含 `package.json`。CLI 只修改选定项目的清单和配置文件，不改业务入口，不执行可选工具的初始化命令。

## 从本仓库运行

在 micro-tools 根目录安装依赖后执行。将示例路径换成目标项目的路径。

```bash
# 查看可选包、项目声明的依赖和本地版本
pnpm run init:mt /path/to/app --list

# 交互式预览，不修改目标项目
pnpm run init:mt /path/to/app --dry-run

# 确认计划后写入配置并安装
pnpm run init:mt /path/to/app
```

根命令会先构建 CLI。构建后也可以直接调用 `node packages-cli/cli-init/bin/index.mjs`，不传路径时使用当前目录。发布到 npm 后，可在目标目录运行 `pnpm dlx @mt-kit/cli-init` 或 `npx @mt-kit/cli-init`。

运行 CLI 需要 Node.js 22.17 或更高版本。选择本仓库的 ESLint 配置时，Node.js 还需满足 `^22.22.2 || >=24.15.0`。

## 交互流程

1. 选择目标项目。在工作区根目录运行时，可以选择根项目或任一成员。直接指定子目录时只处理该项目。
2. 确认检测到的框架。CLI 会读取 `dependencies`、`devDependencies`、`peerDependencies`、`optionalDependencies` 和配置文件名，识别 Vue、React、Next.js、Node.js、TypeScript 和 Tailwind CSS。版本优先取自 `node_modules`，读取不到时使用清单声明。
3. 按空格多选，按回车进入下一组。工程配置按项目类型预选。当前框架的组件和 Hooks 优先展示，其他框架、通用工具、类型包、CLI 和第三方开发工具也会逐组提示。每组都可留空。
4. 确认缺少的配套依赖。例如选择 `@mt-kit/vue-echarts` 会检查 Vue、ECharts 以及其依赖 `@mt-kit/vue-hooks` 需要的 Vue Router。可补齐依赖或跳过相关包。遇到已知版本冲突会说明原因，不自动升级现有依赖。
5. 检查文件、脚本和待安装的版本。确认后才会写入。仅新增配置或脚本时不执行安装，重复运行会跳过相同内容。

本地运行会扫描本仓库的公开工作区包和根项目的开发依赖，排除私有包和初始化工具自身。构建时将相同清单写入 `dist/catalog.json`，发布后随 CLI 分发。第三方工具只按选择加入开发依赖。例如选择 Husky 不会自动修改 Git 钩子。

## 生成内容

| 选择的包 | 默认配置文件 | 新增脚本 |
| --- | --- | --- |
| `@mt-kit/eslint-config` | `eslint.config.mjs` | `lint:eslint`、`lint:eslint:fix` |
| `@mt-kit/prettier-config` | `.prettierrc.mjs` | `lint:prettier`、`lint:prettier:fix` |
| `@mt-kit/stylelint-config` | `stylelint.config.mjs` | `lint:css`、`lint:css:fix` |
| `@mt-kit/ts-config` | `tsconfig.json` 或现有应用子配置 | `typecheck` |

JavaScript 项目默认不预选 TypeScript 配置，Node.js 项目默认不预选 Stylelint。Vue 项目使用 `vue-tsc` 检查类型。已有同名脚本始终保留。项目已使用旧版 ESLint 配置时请先迁移至扁平配置。

## 非交互式用法

```bash
# 输出机器可读清单，不写入文件
node packages-cli/cli-init/bin/index.mjs /path/to/app --list --json

# 只预览指定的三个包及其必要依赖
node packages-cli/cli-init/bin/index.mjs /path/to/app --json \
  --packages @mt-kit/vue-hooks,@mt-kit/request-axios,@mt-kit/cli-run

# 按项目类型安装默认工程配置，合并 TypeScript 配置
node packages-cli/cli-init/bin/index.mjs /path/to/app --yes --strategy merge
```

| 参数 | 行为 |
| --- | --- |
| `--list` | 列出项目依赖和可选包，随后退出 |
| `--dry-run` | 仅预览，终端中仍可交互选择 |
| `--json` | 跳过交互，输出只读计划，和 `--list` 一起使用时输出清单 |
| `--packages <names>` | 仅使用逗号分隔的完整包名，替代默认选择 |
| `--framework <name>` | 指定 `vue`、`react`、`node` 或 `base` |
| `--strategy <mode>` | 指定 `skip`、`merge` 或 `overwrite` |
| `--yes` 或 `-y` | 使用默认或指定选项并补齐配套依赖，跳过确认。遇到冲突以非零状态退出 |

没有交互终端时，写入必须显式传入 `--yes`。对工作区使用非交互命令时，路径应直接指向要修改的包。

## 保护已有文件

- `skip` 是默认策略，保留已有配置。
- `merge` 只合并可解析的 TypeScript JSONC 配置，保留注释、路径别名和已有选项。已有 JS 配置会给出手动接入提示，不会在扫描时执行项目代码。
- `overwrite` 在备份后替换可识别的单个 ESM 配置或 TypeScript 配置。遇到多份配置、嵌入清单的配置或无法解析的文件会保留原状。
- 需要新增依赖时，根据 `packageManager` 和锁文件选择 pnpm、npm、Yarn 或 Bun，在工作区根目录执行安装。独立项目未声明包管理器也没有锁文件时使用 npm。
- 写入前会在系统临时目录备份涉及的原文件。安装失败会尝试恢复项目清单、配置和锁文件，并报告备份路径。包管理器对 `node_modules` 的改动和生命周期脚本的其他副作用无法通过该备份恢复。
