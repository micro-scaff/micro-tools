---
"@mt-kit/utils": patch
"@mt-kit/env": patch
"@mt-kit/conf": patch
"@mt-kit/style": patch
---

修复 Node.js 原生加载 ESM 时的目录导入和 DOM 访问错误。工具库为 CommonJS 提供独立的 `.cjs` 入口，并保留原有浏览器 UMD 文件。
