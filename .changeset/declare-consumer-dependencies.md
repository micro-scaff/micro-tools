---
"@mt-kit/lit": patch
"@mt-kit/react-rc": patch
"@mt-kit/react-hooks": patch
"@mt-kit/react-ant-design-extra": patch
"@mt-kit/vue-hooks": patch
"@mt-kit/global-style": patch
---

补充 Lit、React 和 Hooks 的运行时及公开类型依赖，修复 React 组件在 Node.js 下的导入。React 18 项目无需安装 React 19 的 Ant Design 补丁。发布包排除 Storybook 静态产物。
