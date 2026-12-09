---
name: mt-vite-plugins
description: 在内部或外部项目使用或排查 @mt-kit/vite-plugins 的 libPlugin，适用于 Vite 库模式入口、ES 和 UMD 产物、外部依赖与全局变量、声明生成以及 npm exports 配置。
---

# MT Vite Plugins

先看目标库的 `vite.config.*`、`package.json`、TypeScript 配置和构建目录，确认目标消费方式。把插件作为开发依赖加到运行 Vite 的项目或 workspace，从 `@mt-kit/vite-plugins` 根入口命名导入 `libPlugin`。外部项目使用自身的包管理器和构建脚本。

- `libPlugin({ name })` 负责设置 Vite 库模式及 Rollup 配置。入口相对于调用时的 `process.cwd()` 解析，默认使用 `./src/index.ts` 并生成 `index.es.js` 与 `index.umd.js`。
- 声明文件由独立的 `vite-plugin-dts` 生成。按目标库的 `tsconfig`、入口和输出目录配置声明生成，再对照实际产物填写 `types` 和 `exports`。
- 配置外置依赖时检查模块 ID、宿主依赖声明和 UMD 全局名。若同时支持浏览器脚本、ESM 和 CommonJS，分别验证承诺的消费入口。

查选项和接入示例，或排查产物、依赖外置和声明文件时，读 [库构建配置](references/library-build.md)。维护插件源码时，入口为 `packages-vite-plugins/src/index.ts`，用 `pnpm --filter @mt-kit/vite-plugins build` 构建插件本身，再用实际消费该插件的库验证。
