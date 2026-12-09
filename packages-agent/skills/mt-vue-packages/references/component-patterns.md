# 使用模式

## 组件类

`@mt-kit/vue-components` 适合直接导入组件：

```ts
import {
  AnimationFrame,
  CountTo,
  Scrollbar,
  getAnimationFrameUrls
} from "@mt-kit/vue-components";
import "@mt-kit/vue-components/style.css";
```

使用 `AnimationFrame` 时，检查生成的帧 URL 能否访问，以及 Canvas 容器是否有可用尺寸。使用 `Scrollbar` 时，检查容器高度和内容是否溢出。

## Hook 类

`@mt-kit/vue-hooks` 适合在 `setup` 或组合式函数中调用。使用时注意：

- 不在普通模块顶层调用依赖 Vue 生命周期的 hook。
- 涉及 DOM 的 hook 需要在客户端或 mounted 后使用。
- `useLocationQuery` 会调用 Vue Router 的 `useRoute` 和 `useRouter`。在已安装路由的组件中使用。

## Directive 类

`@mt-kit/vue-directives` 导出接收 Vue app 实例的注册函数。在 `app.mount()` 前调用：

```ts
import {
  directiveConversionTime,
  directiveDraggable
} from "@mt-kit/vue-directives";

directiveDraggable(app);
directiveConversionTime(app);
```

模板中使用 `v-directive-draggable` 和 `v-directive-conversion-time`。拖拽指令接收是否允许超出边界的布尔值，时间转换指令在挂载时读取元素文本中的时间戳。

## Element Plus 增强

`vue-element-plus-extra` 适合封装 dialog、form 和 message 交互。排查时重点看：

- `element-plus` 是否安装。
- 弹窗是否依赖当前 Vue app 的插件或注入值。`open` 和 `openIndirect` 会创建独立的 Vue app。需要继承现有上下文时，在应用组件树内使用 `WithModel`。
- 弹窗关闭、表单状态和异步提交是否正确处理。

## ECharts

`useECharts` 适合封装图表初始化和更新。排查时重点看：

- 容器是否有宽高。
- option 是否稳定。
- resize 和 dispose 是否在正确生命周期中执行。
