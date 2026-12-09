---
name: mt-global-style
description: 在浏览器或服务端渲染项目中接入、定制和排查 @mt-kit/global-style。适用于运行时插入 CSS、生成服务端 style 标签、使用 root/reset/HTML 样式预设，以及处理样式 ID 冲突和重复注入。
---

# MT Global Style

先检查使用方的包管理器、已安装版本、渲染环境和全局样式入口。在实际调用的应用包安装 `@mt-kit/global-style`，从包的 ESM 根入口导入。

## 选择入口

| 命名导出 | 用途 |
| --- | --- |
| `createGlobalStyle(css, options?)` | 插入自定义全局 CSS。可配置 `id`、`forceUpdate` 和 `target`。 |
| `createRootStyle(css?)` | 加载 `:root` 下的 `--micro-style-*` 默认变量。 |
| `createResetStyle(css?)` | 加载默认变量和浏览器样式重置。 |
| `createHtmlStyle(css?)` | 加载默认变量以及 `a`、`code`、`del`、`mark`、`kbd` 的元素样式。 |

预设会把传入的 CSS 追加在自身规则末尾。三个预设共享 `global-style` ID，客户端连续调用会更新同一个 `<style>`，最终保留最后一次写入的内容。选一个预设，再把额外规则作为参数传入，或用 `createGlobalStyle` 给额外规则分配独立 ID。

```ts
import { createGlobalStyle, createResetStyle } from "@mt-kit/global-style";

createResetStyle(":root { --micro-style-font-size: 16px; }");

createGlobalStyle(".app-content { line-height: 1.5; }", {
  id: "app-content-style",
});
```

遇到 SSR、样式被覆盖或挂载位置问题时，读 [注入和 SSR](references/style-injection.md)。维护本仓库时，在 `packages-theme/global-style` 的 `src/index.ts`、`src/style/` 和 `src/utils/create-global-style.ts` 核对导出和行为。
