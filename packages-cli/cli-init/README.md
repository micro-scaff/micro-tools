# @mt-kit/cli-init

在已有项目中按需接入 ESLint、Prettier、Stylelint 和 TypeScript 配置，也可以单独安装组件、Hooks 或工具包。CLI 会先列出依赖、配置文件和脚本的变更，交互模式下确认后才会写入。

## 快速开始

进入包含 `package.json` 的项目根目录，使用 npm 自带的 `npx` 启动，无需全局安装。

```bash
npx @mt-kit/cli-init
```

运行 CLI 需要 Node.js 22.17.0 或更高版本。默认预选的 `@mt-kit/eslint-config` 要求 Node.js 版本满足 `^22.22.2 || >=24.15.0`。

1. 确认检测到的框架。在工作区根目录运行时，先选择根项目或某个子包。
2. 按空格勾选或取消包，按回车进入下一组。每组都可以留空。
3. 如果缺少配套依赖，选择补齐依赖或跳过相关包。遇到版本冲突时，可以跳过不兼容的包，CLI 不会自动升级已有依赖。
4. 核对目标目录和变更清单，在「应用以上变更？」处选择「是」即可写入。

## 常用命令

### 查看可选包和预览变更

```bash
# 查看当前项目的依赖、已安装版本和可选包
npx @mt-kit/cli-init --list

# 交互选择，只预览，不写入文件或安装依赖
npx @mt-kit/cli-init --dry-run

# 跳过提问，预览当前项目的默认配置
npx --yes @mt-kit/cli-init --yes --dry-run
```

### 只接入 Prettier

`--packages` 会替代默认选择。请使用 `--list` 中的完整包名，多个包名用逗号分隔。CLI 仍会检查所选包需要的配套依赖。

```bash
npx @mt-kit/cli-init --packages @mt-kit/prettier-config
```

如果项目还没有 Prettier 配置，确认后会生成 `.prettierrc.mjs`。在项目目录运行 `npm run lint:prettier` 检查格式，或运行 `npm run lint:prettier:fix` 自动格式化。

### 为工作区子包安装依赖

从工作区根目录执行下面的命令，只为 `apps/web` 选择 Vue Hooks 和请求库。将路径换成实际子包目录，该目录必须包含自己的 `package.json`。

```bash
npx @mt-kit/cli-init ./apps/web --packages @mt-kit/vue-hooks,@mt-kit/request-axios
```

CLI 会检查 Vue 和 Vue Router 的版本。安装后需要在业务代码中自行导入所选功能，CLI 不会修改应用入口。

### 在脚本或 CI 中运行

包名前的 `--yes` 让 `npx` 跳过下载确认，包名后的 `--yes`（简写为 `-y`）让 CLI 跳过交互。没有交互终端时，写入项目必须传入后者。在工作区中请直接指定目标子包路径，省略路径时处理当前目录。

```bash
# 输出 JSON 格式的变更计划，不写入项目
npx --yes @mt-kit/cli-init ./apps/web --strategy merge --json

# 按同样的选项应用默认工程配置，并补齐缺少的配套依赖
npx --yes @mt-kit/cli-init ./apps/web --strategy merge --yes
```

`--json` 始终只读，与 `--list` 一起使用时输出项目和可选包清单。非交互模式下遇到已知版本冲突时，CLI 会以非零状态退出，不写入项目。

如果希望团队使用同一版本的 CLI，可以在目标项目中将它安装为开发依赖，通过本地命令 `mt-cli-init` 运行。

```bash
npm install --save-dev @mt-kit/cli-init
npm exec -- mt-cli-init --help
```

## 配置文件和脚本

CLI 根据项目类型预选工程配置。JavaScript 项目默认不选 TypeScript 配置，Node.js 项目默认不选 Stylelint。也可以通过 `--framework` 指定 `vue`、`react`、`node` 或 `base`（通用 Web）。

| 选中的包 | 默认配置文件 | 新增的 `package.json` 脚本 |
| --- | --- | --- |
| `@mt-kit/eslint-config` | `eslint.config.mjs` | `lint:eslint`、`lint:eslint:fix` |
| `@mt-kit/prettier-config` | `.prettierrc.mjs` | `lint:prettier`、`lint:prettier:fix` |
| `@mt-kit/stylelint-config` | `stylelint.config.mjs` | `lint:css`、`lint:css:fix` |
| `@mt-kit/ts-config` | `tsconfig.json` 或项目引用的 `tsconfig.app.json`、`tsconfig.node.json` | `typecheck` |

Vue 项目的 `typecheck` 使用 `vue-tsc`，其他项目使用 `tsc`。如果项目只有旧版 `.eslintrc*` 或 `package.json` 中的 `eslintConfig`，CLI 会跳过 ESLint 配置和脚本，请先迁移到扁平配置。

Husky 等第三方开发工具只会加入开发依赖，CLI 不会代为执行初始化命令或设置 Git 钩子。

## 已有配置怎么处理

所有策略都会保留已有的同名脚本。可在交互时选择处理方式，也可以用 `--strategy` 指定。

| 策略 | 对已有配置的处理 |
| --- | --- |
| `skip`（默认） | 保留原文件，仍可新增依赖和缺少的脚本。 |
| `merge` | 仅合并可解析的 TypeScript JSONC 配置，保留注释、路径别名和已有选项。JavaScript 配置需手动合并。 |
| `overwrite` | 备份后替换可解析的 TypeScript 配置，或同一工具唯一的 ESM 配置（`.mjs` 或声明了 `"type": "module"` 的项目中的 `.js`）。 |

## 依赖安装与回滚

只有新增依赖时才会执行安装。CLI 优先读取项目的 `packageManager`，再根据锁文件识别包管理器。独立项目两者都没有时默认使用 npm。工作区项目在工作区根目录执行安装，可能更新共享锁文件。

写入前，CLI 会在系统临时目录备份受影响的原文件。安装失败时会尝试恢复 `package.json`、配置文件和锁文件，并报告备份路径。备份无法撤销 `node_modules` 的变动或安装脚本产生的其他改动。
