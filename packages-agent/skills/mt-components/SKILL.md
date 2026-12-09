---
name: mt-components
description: 在内部或外部项目接入、迁移或排查 @mt-kit/components 提供的原生浏览器 UI 功能，包括 CSS 三角形、元素拖拽、Vite 风格错误覆盖层和 Iconfont 样式注入。
---

# MT Components

先确认目标项目实际安装的版本和调用环境。依赖加到使用组件的项目或 workspace，从 `@mt-kit/components` 根入口按需命名导入。维护本仓库时，用 `packages-components/src/index.ts`、各模块实现和生成的声明文件确认公开 API；`countTo` 等源码或演示条目只有经根入口导出才属于公开 API。

| 导出 | 用途 |
| --- | --- |
| `cssGenerateTriangle` | 生成 CSS 三角形的样式字符串 |
| `draggable` | 给 DOM 元素绑定鼠标拖拽，读取偏移量 |
| `imitationViteError` | 创建内嵌或对话框式错误覆盖层 |
| `injectIconfont` | 将 Iconfont 的 Font class 样式表插入文档 |

DOM 操作放在浏览器挂载后执行，按实际调用方式验证拖拽、关闭或样式加载。维护包本身时运行 `pnpm --filter @mt-kit/components build`，并检查 ES 产物和对应声明。外部项目使用自己的包管理器和构建脚本。

查具体参数、浏览器示例或排查 README 与实现不一致时，读 [接入与排错](references/browser-usage.md)。
