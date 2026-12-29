---
"@mt-kit/react-ant-design-extra": major
"@mt-kit/skills": patch
---

`@mt-kit/react-ant-design-extra` 2.x 要求 `antd >=6.3.0`，继续支持 React 18 及以上版本。弹窗和抽屉适配 Ant Design 6 的遮罩与尺寸 API，并更新接入指南。升级后请移除 Ant Design 5 的 React 19 兼容补丁及其入口导入。仍使用 Ant Design 5 的项目可保留扩展包 1.x。

修复自定义按钮的回调绑定，点击取消不再触发提交。
