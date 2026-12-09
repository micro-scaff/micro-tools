# 浏览器组件接入与排错

## 样式字符串与字体

`cssGenerateTriangle(color, size, direction?)` 返回可应用到内联样式的 CSS 声明，`size` 单位为像素，方向可为 `top`、`bottom`、`left` 或 `right`，默认 `bottom`。函数本身无需 DOM。

```ts
import { cssGenerateTriangle, injectIconfont } from "@mt-kit/components";

const triangle = document.querySelector<HTMLElement>(".triangle");
if (triangle) {
  triangle.style.cssText += cssGenerateTriangle("red", 10, "top");
}

injectIconfont("//at.alicdn.com/t/your-font.css");
```

`injectIconfont(fontFamily)` 接受 Iconfont 的 Font class 样式表地址，当前实现会拼接 `https:`，传入以 `//` 开头的地址。应用图标时，还需写样式表中对应的 class。加载失败时看浏览器 Network 和控制台，确认地址、CSP 和响应状态。该函数返回 `void`，链接加载失败会在浏览器的 `error` 事件中抛错。

## 拖拽

`draggable(el, overflow?, options?)` 接受已挂载的元素，第二个参数默认为 `false`，以文档视口为边界，`true` 允许拖出边界。实现使用鼠标事件，拖动会写元素的内联 `position` 和 `transform`；已有 transform 时可将拖拽绑定到外层元素。复现 README 的全屏演示时，注意根元素、body 的宽高和滚动设置。

默认创建 `IntersectionObserver`，元素离开视口后无法开始新的拖拽。传入 `{ observer: true }` 会直接绑定鼠标事件并跳过观察器，适合在没有观察器的测试环境验证鼠标逻辑。声明允许只返回偏移量，先检查是否有 `offDraggable()` 再调用。该方法移除元素的 `mousedown` 监听和观察器，正在拖拽时文档上的监听会等到 `mouseup` 才移除。通过返回对象上的 `offsetX`、`offsetY` 读取当前偏移量。

```ts
import { draggable } from "@mt-kit/components";

const panel = document.querySelector<HTMLElement>(".drag-panel");
const drag = panel ? draggable(panel) : undefined;

// 在页面或组件卸载时调用。
function dispose() {
  if (drag && "offDraggable" in drag && typeof drag.offDraggable === "function") {
    drag.offDraggable();
  }
}
```

## 错误覆盖层

`imitationViteError(err, dialog?)` 接收包含字符串 `message` 和 `stack` 的对象，可补充 `id`、`frame`、`plugin` 或 `loc`。若已有 `Error` 或字符串，先整理成该结构。函数返回 DOM 元素，调用者可把默认的内嵌模式挂到容器，或传 `true` 作为对话框挂到 `document.body`。对话框支持点击背景或按 Escape 关闭。

```ts
import { imitationViteError } from "@mt-kit/components";

function showError(error: unknown) {
  const err = error instanceof Error ? error : new Error(String(error));
  document.body.append(imitationViteError({
    message: err.message,
    stack: err.stack ?? ""
  }, true));
}
```

覆盖层由浏览器 Custom Elements 注册，创建时需要 `customElements` 和 DOM。服务端渲染或 Node 测试中应在客户端生命周期内挂载。在排查模块导入时分别检查 ES 入口与 `require` 返回值：当前包将 `require` 指向 `type: "module"` 下的 UMD `.js` 文件，不能据此假定可以获得 CommonJS 命名导出。
