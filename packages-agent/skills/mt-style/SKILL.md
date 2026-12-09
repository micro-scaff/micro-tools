---
name: mt-style
description: 在应用中接入、迁移或排查 @mt-kit/style 的静态全局 CSS 和文本省略类。适用于通过公开 CSS 子路径加载 reset 或 indivHtml、覆盖 --micro-style-* 变量，以及处理 cssEllipsis 在 Flex 布局中的截断问题。
---

# MT Style

先确认目标应用的包管理器、锁定版本和全局 CSS 入口。用目标项目的包管理器把 `@mt-kit/style` 安装到实际使用它的应用包，通过以下公开入口按需接入。

| 入口 | 用途 |
| --- | --- |
| `@mt-kit/style/reset` | CSS 副作用导入。重置浏览器默认样式，包括列表、表格以及 `html`、`body` 的字号和字体。 |
| `@mt-kit/style/indivHtml` | CSS 副作用导入。为 `a`、`code`、`del`、`mark` 提供全局元素样式。 |
| `@mt-kit/style` | 命名导出 `cssEllipsis(lineClamp = 1): string`，返回可直接应用到元素的 Emotion 类名。 |

## 加载和覆盖全局样式

在应用入口按需导入。两份 CSS 同时使用时，先导入 reset，再导入 HTML 元素样式，接着加载组件库样式或项目覆盖样式。排查全局样式回归时，先确认项目是否已有 reset，以及哪一条规则最终生效。

```ts
import "@mt-kit/style/reset";
import "@mt-kit/style/indivHtml";
```

两个 CSS 入口都会加载 `root.css` 中的默认变量。通过后加载的项目 CSS 在 `:root` 覆盖 `--micro-style-font-family`、`--micro-style-font-size`、`--micro-style-a-color` 等变量。排查子路径解析时检查已安装包的 `exports`，保留 `indivHtml` 的大小写。`root.css` 由包内样式引用。

启用 `noUncheckedSideEffectImports` 后，如果 TypeScript 报 TS2307，先确认构建工具能解析这两个 CSS 入口。然后在应用 `tsconfig` 包含的声明文件中补充实际使用的模块名。

```ts
declare module "@mt-kit/style/reset";
declare module "@mt-kit/style/indivHtml";
```

## 使用文本省略类

```ts
import { cssEllipsis } from "@mt-kit/style";

const summaryClass = cssEllipsis(3);
```

把返回值交给 React `className`、Vue `:class` 或 DOM 的 `classList.add()`。选择正整数行数，省略参数时按一行处理。若文字没有截断，检查实际渲染宽度、类名和 `-webkit-line-clamp` 的计算样式。Flex 容器中的项目通常还要允许收缩，可在需要收缩的 flex item 上设置 `min-width: 0`。

当前 ESM 产物在加载时会初始化 Emotion，并访问 `document`。在 SSR 项目遇到 `document is not defined` 时，将包根入口的导入放到实际只在浏览器运行的模块。首屏就需要截断时，可以在项目静态 CSS 中定义截断类。

维护本仓库时，从 `packages-style/package.json`、`packages-style/style/` 和 `packages-style/src/css-ellipsis/index.ts` 核对公开入口和实现。构建目标应用后，在页面检查 CSS 的级联结果和长文本截断。
