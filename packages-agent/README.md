# Agent

这里存放可复用的 Agent Skills 和 MCP 配置。Skill 提供特定任务的操作步骤、参考资料和验证方法。

当前目录以 Codex 使用为主，同时尽量兼容 Agent Skills 标准和 Claude Code。

## 安装 Skills

需要 Node.js 20 或更高版本。在目标项目的根目录运行以下命令。用方向键移动、空格勾选、回车确认，CLI 会把选中的 Skill 整目录复制到 `.agents/skills/`。

```bash
npx @mt-kit/skills@latest init --ai codex
```

在脚本或 CI 中可以重复传入 `--skill`，直接指定要安装的 Skill。

```bash
npx @mt-kit/skills@latest init --ai codex --skill mt-dev-configs --skill mt-request-axios
```

已有同名目录时默认跳过。传入 `--force` 会替换选中的整个 Skill 目录，包括目录内的本地修改。所有 Skill 随 npm 包发布，`init` 从包中复制选中的文件。

安装后，在 Codex 提示词中通过 `$skill-name` 调用，例如「使用 $mt-dev-configs 检查当前项目的 ESLint 接入」。

## 先看这个

| 你想做什么 | 看哪里 |
| --- | --- |
| 找已有 skill | [Skills 清单](#skills-清单) |
| 新写一个 skill | [书写规范](#书写规范) |
| 看官方规范 | [Skill 书写规范官方文档](#skill-书写规范官方文档) |
| 看示例 | [Skill 经典示例](#skill-经典示例) |
| 在项目中安装和使用 | [安装 Skills](#安装-skills) |
| 给别人用 | [Skill 怎么发布](#skill-怎么发布) |
| 配合 MCP 或其他 Agent | [Skill 怎么配合其他 Agent 和 MCP 使用](#skill-怎么配合其他-agent-和-mcp-使用) |

## Skill 书写规范官方文档

优先参考这些官方资料。平时写 skill 不需要全读，遇到不确定的字段、发布方式或工具集成时再查。

| 主题 | 文档 |
| --- | --- |
| Agent Skills 标准 | [Agent Skills Specification](https://agentskills.io/specification) |
| Codex skills | [OpenAI Codex Agent Skills](https://developers.openai.com/codex/skills) |
| Codex plugins | [OpenAI Codex Build plugins](https://developers.openai.com/codex/plugins/build) |
| Codex MCP | [OpenAI Codex MCP](https://developers.openai.com/codex/mcp) |
| Codex subagents | [OpenAI Codex Subagents](https://developers.openai.com/codex/subagents) |
| Claude Code skills | [Claude Code Skills](https://code.claude.com/docs/en/skills) |
| Claude Code plugins | [Claude Code Plugins](https://code.claude.com/docs/en/plugins) |
| Claude Code MCP | [Claude Code MCP](https://code.claude.com/docs/en/mcp) |
| Claude Code subagents | [Claude Code Subagents](https://code.claude.com/docs/en/sub-agents) |

## Skills 清单

| Skill | 包名 | 用途 |
| --- | --- | --- |
| `mt-dev-configs` | `@mt-kit/eslint-config`、`@mt-kit/prettier-config`、`@mt-kit/stylelint-config`、`@mt-kit/ts-config` | 为内部或外部项目接入、迁移、定制和排查 MT 开发配置包 |
| `mt-vue-packages` | `@mt-kit/vue-components`、`@mt-kit/vue-config`、`@mt-kit/vue-directives`、`@mt-kit/vue-echarts`、`@mt-kit/vue-element-plus-extra`、`@mt-kit/vue-hooks` | 为内部或外部 Vue 项目接入、使用和排查 MT Vue 包 |
| `mt-react-packages` | `@mt-kit/react-ant-design-extra`、`@mt-kit/react-hooks`、`@mt-kit/react-rc` | 为内部或外部 React 项目接入、使用和排查 MT React 包 |
| `mt-request-axios` | `@mt-kit/request-axios` | 为内部或外部项目接入、定制和排查 `@mt-kit/request-axios` |
| `mt-style` | `@mt-kit/style` | 接入 `@mt-kit/style` 的 CSS 重置、HTML 元素样式和文本省略 |
| `mt-utils` | `@mt-kit/utils` | 选择和使用 `@mt-kit/utils` 的数据、异步及浏览器工具 |
| `mt-vite-plugins` | `@mt-kit/vite-plugins` | 配置和排查 `@mt-kit/vite-plugins` 的构建插件 |
| `mt-types` | `@mt-kit/types` | 复用 `@mt-kit/types` 的 TypeScript 类型并排查类型解析 |
| `mt-global-style` | `@mt-kit/global-style` | 使用 `@mt-kit/global-style` 生成、注入和覆盖全局主题样式 |
| `mt-components` | `@mt-kit/components` | 使用 `@mt-kit/components` 的框架无关 DOM 和浏览器 UI 工具 |

## 外部项目使用规则

外部项目接入时，按 `SKILL.md` 的指引读取所需参考。有单独的 `references/external-usage.md` 时，先读其中的外部使用约定：

- 先看外部项目自己的 `package.json`、锁文件、配置文件和源码入口。
- 不假设外部项目使用 pnpm、workspace、catalog 或本仓库脚本。
- 从 npm 包名导入 MT 包，不引用 `micro-tools` 仓库里的源码路径。
- 优先使用外部项目已有的 `lint`、`typecheck`、`build`、`storybook` 或测试脚本验证。

## 书写规范

### 一个 skill 应该解决什么

适合做成 skill 的内容：

- 一类会重复出现的任务，例如“接入 ESLint 配置”。
- 一套稳定流程，例如“发布 npm 包”。
- 一份项目知识，例如“组件库目录规范”。
- 一组需要按需读取的资料，例如“配置映射、接入模板、排错指南”。

不适合做成 skill 的内容：

- 只执行一次的临时任务。
- 与当前项目无关的长篇说明。
- 没有被 `SKILL.md` 引用的杂散文档。

### 目录结构

每个 skill 至少包含 `SKILL.md` 和 `agents/openai.yaml`，其他目录按需添加。

```text
skill-name/
├── SKILL.md
├── agents/
│   └── openai.yaml
├── scripts/
├── references/
└── assets/
```

文件作用：

- `SKILL.md`：必需。skill 的入口文件，写触发条件和核心步骤。
- `agents/openai.yaml`：必需。Codex UI 展示信息、默认提示、是否允许自动触发、工具依赖。
- `scripts/`：可选。放可重复执行的脚本，比如生成、校验、转换、提取。
- `references/`：可选。放较长的说明资料，比如配置映射、接入模板、排错指南。
- `assets/`：可选。放模板、图片、字体、示例数据、样板工程等资源。

### `SKILL.md` 怎么写

`SKILL.md` 的开头必须是 YAML frontmatter。

```md
---
name: skill-name
description: 说明这个 skill 做什么，以及什么时候应该使用。
---

这里写 Agent 需要遵循的具体流程。
```

字段含义：

- `name`：必填。skill 名称，使用小写字母、数字和连字符，例如 `mt-dev-configs`。
- `description`：必填，单行 80–1024 个字符。用于说明触发场景。Agent 主要靠它判断什么时候使用这个 skill。
- `license`：可选。许可声明或许可文件名。
- `metadata`：可选。作者、版本、团队等补充信息。
- `allowed-tools`：可选。不同工具支持不完全一致，只在明确需要时使用。

写 `description` 时要说清楚三件事：

- 这个 skill 解决什么问题。
- 什么场景下应该使用。
- 覆盖哪些技术或文件类型。

好例子：

```md
description: 当需要为内部或外部项目接入、迁移、定制或排查 @mt-kit/eslint-config 时使用。覆盖 JavaScript、TypeScript、Vue、React、JSON/JSONC、import 排序和常见 ESLint 报错。
```

不推荐：

```md
description: 帮助处理 ESLint。
```

### `agents/openai.yaml` 怎么写

`agents/openai.yaml` 是 Codex 侧的展示和策略配置。

```yaml
interface:
  display_name: "MT Dev Configs"
  short_description: "帮助内部和外部项目接入、迁移、组合和排查 MT 开发配置包"
  default_prompt: "使用 $mt-dev-configs 为这个项目接入或排查 MT 开发配置包。"

policy:
  allow_implicit_invocation: true

dependencies:
  tools:
    - type: "mcp"
      value: "openaiDeveloperDocs"
      description: "读取 OpenAI 官方文档"
      transport: "streamable_http"
      url: "https://developers.openai.com/mcp"
```

字段含义：

- `interface.display_name`：展示名称。
- `interface.short_description`：必填，使用双引号，长度为 25–64 个字符。
- `interface.default_prompt`：必填，使用双引号，必须包含当前 Skill 的 `$skill-name`。
- `policy.allow_implicit_invocation`：是否允许 Codex 根据任务自动触发。不写时默认允许。
- `dependencies.tools`：声明依赖的 MCP 或工具，方便安装和使用时提醒用户配置。

### 写作原则

- 一个 skill 只做一类事。
- `SKILL.md` 写核心流程，长细节放到 `references/`。
- 需要稳定执行的逻辑放到 `scripts/`，不要每次让 Agent 临时重写。
- 所有 reference 都要能从 `SKILL.md` 找到入口。
- 单个 skill 要自包含；不要从 `SKILL.md` 引用兄弟 skill 或上级目录里的共享文件。
- 文件名使用小写英文和连字符，例如 `integration-recipes.md`。
- 不在 skill 目录里放未引用的 README、CHANGELOG、QUICK_REFERENCE。

## Skill 经典示例

### 参考知识类

适合编码规范、API 约定、项目风格、领域知识。

```md
---
name: api-conventions
description: API 设计规范。用于新增或修改接口、统一错误格式、请求校验和响应结构。
---

新增 API 时：

1. 使用 RESTful 路径命名。
2. 返回统一错误结构。
3. 对输入参数做显式校验。
4. 为边界情况补充测试。
```

### 任务流程类

适合部署、发布、迁移、修复 issue 等明确流程。

```md
---
name: fix-issue
description: 修复指定 GitHub issue。用于用户要求按 issue 编号实现、补测试并提交修复时。
---

修复 issue $ARGUMENTS：

1. 读取 issue 描述和验收标准。
2. 定位相关代码。
3. 实现最小修复。
4. 补充或更新测试。
5. 总结改动和验证结果。
```

### 脚本增强类

适合需要可重复、可验证输出的任务。`SKILL.md` 负责说明何时运行脚本，脚本放在 `scripts/`。

```text
codebase-visualizer/
├── SKILL.md
└── scripts/
    └── visualize.py
```

````md
---
name: codebase-visualizer
description: 生成代码库结构可视化。用于理解新仓库、检查目录规模或定位大型文件。
---

从项目根目录运行：

```bash
python3 ${SKILL_DIR}/scripts/visualize.py .
```
````

### 当前仓库示例

`mt-dev-configs` 是一个“参考知识 + 接入流程”类 skill：

- `SKILL.md`：触发说明、项目类型判断和主流程。
- `references/package-map.md`：MT 开发配置包的包名、入口和用途。
- `references/eslint-config-map.md`：`@mt-kit/eslint-config` 的内部模块映射。
- `references/eslint-integration-recipes.md`：外部项目安装和 ESLint 配置模板。
- `references/troubleshooting.md`：跨工具常见问题分类排查。

## Skill 怎么发布

Skill 源文件维护在 `packages-agent/skills/<skill-name>`。发布前在仓库根目录运行以下命令，检查入口元数据、Codex 配置、文档链接和代码围栏。

```bash
pnpm --filter @mt-kit/skills build
```

所有 Skill 随 `@mt-kit/skills` 发布到 npm。项目接入见 [安装 Skills](#安装-skills)。

## Skill 怎么配合其他 Agent 和 MCP 使用

### Skill、MCP、Agent 分别负责什么

| 角色 | 负责什么 |
| --- | --- |
| Skill | 告诉 Agent 怎么做：流程、规则、输出格式、参考资料 |
| MCP | 给 Agent 工具和外部上下文：GitHub、Figma、Sentry、数据库、浏览器、文档系统 |
| Agent | 读 skill，调用 MCP 或本地工具，完成任务 |

简单说：skill 是说明书，MCP 是工具箱，Agent 是执行者。

### 与 MCP 配合

Codex 中可以在 `agents/openai.yaml` 的 `dependencies.tools` 声明 MCP 依赖；真正的 MCP 配置通常放在 `~/.codex/config.toml` 或项目 `.codex/config.toml`。

Claude Code 中可以通过 `claude mcp add` 或 `.mcp.json` 配置 MCP；需要一起分发时可放进 plugin。

适合配合 MCP 的场景：

- 从 GitHub 读取 issue、PR、review comment。
- 从 Figma 读取设计稿。
- 从 Sentry 读取错误日志。
- 从文档系统读取内部规范。
- 用浏览器或 Playwright 检查页面行为。

### 与 Subagents 配合

当任务会产生大量搜索、日志、测试输出或并行分析时，可以把工作拆给 subagents，主 Agent 只负责汇总。

适合拆给 subagent 的任务：

- 大代码库探索。
- PR review 的安全、测试、性能、可维护性多维扫描。
- 日志或监控数据分析。
- 只读调研和资料归纳。

Codex 中，用户需要明确要求使用 subagents，例如“派生三个 agent 分别检查安全、测试和可维护性”。自定义 agent 可放在 `.codex/agents/` 或 `~/.codex/agents/`。

Claude Code 中，可以用 `context: fork` 让 skill 在隔离上下文运行，也可以在 subagent 配置中预加载 skills。Claude Code 自定义 subagent 通常放在 `.claude/agents/` 或 `~/.claude/agents/`。

### 组合示例

```text
用户请求：
使用 $mt-dev-configs 检查这个外部 Vue 项目的 ESLint 接入问题。

推荐执行：
1. 主 Agent 读取 mt-dev-configs 的 SKILL.md。
2. 读取 references/eslint-integration-recipes.md 判断 Vue 项目配置。
3. 如需官方文档或包版本，调用 docs/search 类 MCP。
4. 如需检查 GitHub issue 或 PR，调用 GitHub MCP。
5. 如果项目很大，派生只读 subagent 分别检查 package.json、eslint.config.* 和 lint 输出。
6. 主 Agent 汇总修改建议和验证命令。
```
