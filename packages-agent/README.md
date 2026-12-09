# Agent

这里存放可复用的 Codex agent 资产，包括 skills 和 MCP 配置。

## 安装 Skills

在目标项目的根目录运行以下命令。用方向键移动、空格勾选、回车确认，CLI 会把选中的 Skill 整目录复制到 `.agents/skills/`。

```bash
npx @mt-kit/skills@latest init --ai codex
```

在脚本或 CI 中可以重复传入 `--skill`，直接指定要安装的 Skill。

```bash
npx @mt-kit/skills@latest init --ai codex --skill mt-dev-configs --skill mt-request-axios
```

已有同名目录时默认跳过。传入 `--force` 会替换选中的整个 Skill 目录，包括目录内的本地修改。所有 Skill 随 npm 包发布，`init` 从包中复制选中的文件。

从本仓库开发或验证时，进入一个临时项目后运行 `node /path/to/micro-tools/packages-agent/bin/mt-skills.mjs init --ai codex`。打包前可用 `pnpm --filter @mt-kit/skills build` 验证 Skill 文件。
