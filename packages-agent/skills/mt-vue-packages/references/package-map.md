# 包映射

| 包 | 路径 | 主要导出 | 适用场景 |
| --- | --- | --- | --- |
| `@mt-kit/vue-components` | `packages-vue/vue-components` | `AnimationFrame`、`getAnimationFrameUrls`、`CountTo`、`Scrollbar` | 序列帧动画和基础 Vue 组件，样式入口为 `@mt-kit/vue-components/style.css` |
| `@mt-kit/vue-config` | `packages-vue/vue-config` | `configErrorHandler` | Vue app 全局错误处理 |
| `@mt-kit/vue-directives` | `packages-vue/vue-directives` | `directiveConversionTime`、`directiveDraggable` | 自定义指令 |
| `@mt-kit/vue-echarts` | `packages-vue/vue-echarts` | `useECharts`、`EChartsOption` | ECharts 实例封装 |
| `@mt-kit/vue-element-plus-extra` | `packages-vue/vue-element-plus-extra` | `DialogMode`、`DialogSize`、`open`、`openIndirect`、`useForm`、`WithModel`、`messages`、`Messages` | Element Plus dialog/message 增强 |
| `@mt-kit/vue-hooks` | `packages-vue/vue-hooks` | `useService`、`useScript`、`useLocationQuery`、`useWatermark`、`useState`、`useMount`、`useContextMenu`、`useEventListener`、`AsyncResult`、`ServiceConfig`、`ServiceFunction` | 通用 Vue composition hooks |

## 构建约定

这些包大多使用：

- Vite 构建。
- Storybook Vue3/Vite 做示例和调试。
- `vite-plugin-dts` 输出类型。
- `dist/index.es.js`、`dist/index.umd.js` 和 `dist/index.d.ts`。

## 依赖关系

- 这些包均声明 `vue >=3.5.0` 为 peer dependency。
- `vue-element-plus-extra` 还声明 `element-plus >=2.11.4` 为 peer dependency。
- `vue-echarts` 还声明 `echarts >=5.6.0` 为 peer dependency，并依赖 `@mt-kit/vue-hooks` 和 `@mt-kit/utils`。
- `vue-hooks` 还声明 `vue-router >=4.6.0` 为 peer dependency，使用 `useLocationQuery` 时需要在 Vue app 中安装路由。运行时依赖为 `lodash-es` 和 `resize-observer-polyfill`，公开类型依赖 `@mt-kit/types`。
- `vue-config` 和 `vue-directives` 的 `package.json` 依赖 `@mt-kit/components`，外部项目需要能解析这个包。
