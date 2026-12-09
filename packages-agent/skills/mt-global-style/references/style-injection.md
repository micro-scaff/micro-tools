# 全局样式注入和 SSR

## 浏览器注入

- `createGlobalStyle(css, { id, forceUpdate, target })` 默认使用 `id: "global-style"`、`forceUpdate: true` 和 `target: "head"`。使用项目内稳定的 ID 标识每个独立样式块。
- 调用时先按 `style[data-global-style="…"]` 在 `document` 中查找已有节点。命中时返回该节点，默认更新 `textContent`。使用 `forceUpdate: false` 可保留已有内容。
- `target` 接受 `"head"`、`"body"` 或已就绪的 `HTMLElement`，只在创建节点时生效。已有节点会留在原来的位置。排查级联时检查最终节点的位置和后续样式的加载顺序。
- 三个预设函数都只接收额外 CSS 字符串。需要独立 ID 或自定义挂载位置时，用 `createGlobalStyle` 注入自有 CSS。使用 `createRootStyle` 或 `createResetStyle` 且无需扩展 CSS 时可传空字符串，避免实现把省略的参数插入为字面量 `undefined`。

## 服务端渲染

- 无 `window` 时，调用返回完整的 `<style data-global-style="…">…</style>` 字符串。把结果通过框架的 HTML head 或样式收集机制放入文档。按 ID 收集一次，并使用项目控制的 CSS 和 ID。
- 浏览器中同一个调用返回 `HTMLStyleElement`，并直接注入或复用节点。优先使用框架的服务端和客户端入口。共用代码需要消费返回值时，通过 `typeof result === "string"` 区分分支。
- 如果客户端也需设置同一块 CSS，使用与服务端相同的 ID。先检查初始 HTML 是否包含样式，再确认挂载后相同 ID 只出现一次。服务器每次调用都会构造字符串，重复输出的样式标签需要在服务端收集时去重。
