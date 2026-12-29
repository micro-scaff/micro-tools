# 排错指南

## Invalid hook call

常见原因：

- hook 在组件外调用。
- 项目存在多份 React。
- 包链接或 workspace 导致 React 解析到不同实例。

先检查 `react` 和 `react-dom` 版本与解析路径。

## Router 相关 hook 报错

`react-hooks` 中部分 hook 依赖 `react-router-dom >=7`。确保组件位于 router provider 下。

## Ant Design extra 报错

检查：

- 扩展包 2.x 是否安装了 `antd >=6.3.0` 和 `react-router-dom >=7`。
- `react` 和 `react-dom` 版本是否一致且至少为 18。
- 从 Ant Design 5 升级后是否已移除原先的 React 19 兼容补丁及其入口导入。
- 是否通过 `open()` 的顶层 `size` 设置抽屉尺寸、`backdropClosable` 设置点击遮罩能否关闭。默认点击遮罩不会关闭弹窗。
- 弹窗是否依赖当前应用的 provider。需要继承时，在对应 provider 下渲染 `WithModel`。

## 类型或构建报错

检查：

- 是否从包名导入，而不是源码路径。
- `dist/index.d.ts` 是否存在。
- TSConfig 是否与 React 项目匹配。
- unbuild 产物是否已生成。
