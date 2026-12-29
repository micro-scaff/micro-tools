# @mt-kit/react-ant-design-extra

## 2.0.0

### Major Changes

- 94b4cac: `@mt-kit/react-ant-design-extra` 2.x 要求 `antd >=6.3.0`，继续支持 React 18 及以上版本。弹窗和抽屉适配 Ant Design 6 的遮罩与尺寸 API，并更新接入指南。升级后请移除 Ant Design 5 的 React 19 兼容补丁及其入口导入。仍使用 Ant Design 5 的项目可保留扩展包 1.x。

  修复自定义按钮的回调绑定，点击取消不再触发提交。

## 1.4.3

### Patch Changes

- 548e931: 补充 Lit、React 和 Hooks 的运行时及公开类型依赖，修复 React 组件在 Node.js 下的导入。React 18 项目无需安装 React 19 的 Ant Design 补丁。发布包排除 Storybook 静态产物。
- Updated dependencies [548e931]
  - @mt-kit/utils@1.8.2

## 1.4.2

### Patch Changes

- docs 文档布丁
- Updated dependencies
  - @mt-kit/utils@1.8.1

## 1.4.1

### Patch Changes

- ⚠️⚠️⚠️ onClose 中第二个参数，后面考虑是否保留❓目前是 deprecated

## 1.4.0

### Minor Changes

- 修复默认值问题

## 1.3.0

### Minor Changes

- 迁移方法到 @mt-kit/utils

## 1.2.0

### Minor Changes

- 当 data 为 Promise 时，会自动显示加载状态

## 1.1.2

### Patch Changes

- 更新文档

## 1.1.1

### Patch Changes

- 优化部分代码

## 1.1.0

### Minor Changes

- 优化弹出框，确保不会内存溢出

## 1.0.1

### Patch Changes

- 修复 catalog 协议未替换的问题

## 1.0.0

### Patch Changes

- 初次发布
