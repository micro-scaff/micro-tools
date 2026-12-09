---
name: mt-utils
description: 在内部或外部项目中接入、维护或排查 @mt-kit/utils。适用于防抖与节流、异步任务队列、进行中的请求去重、对象和查询参数转换、浏览器存储、剪贴板、文件下载、iframe 通信及设备能力检测。
---

# MT Utils

从任务所在的应用或 workspace 检查 `@mt-kit/utils` 的实际版本、调用方和执行环境。沿用项目现有包管理器，通过 `@mt-kit/utils` 根入口使用命名导入。该版本的 `exports` 仅公开包根入口，其中 ESM 和类型走 `dist/`，CommonJS 走 `lib/index.js`。在 monorepo 维护时，用 `packages-utils/src/index.ts` 确认公开符号，再读对应实现。外部项目用已安装版本的声明和实现核对参数及返回值，特别留意仓库 README 示例与实际签名可能不同。

服务端或原生 Node 使用时，先验证运行时能否加载包。当前构建的 ESM 产物包含无扩展名的目录导入，UMD 产物在初始化时引用 `self`，两者在 Node 24 下直接加载均会报错。

- 处理时间窗口内的触发频率、任务排队或重复请求时，读 [异步和事件控制](references/async-control.md)。
- 接入剪贴板、下载、Cookie、存储、iframe、字体或设备信息时，读 [浏览器接口](references/browser-apis.md)。涉及 `window`、`document`、`navigator` 或 Canvas 的调用放在客户端生命周期或交互回调中。
- 处理普通对象和查询参数时，`clone` 使用对象展开做浅拷贝，`queryStringToObject` 接收查询串并为重复键保留最后一个值，`objectValueToString` 用 `String(value)` 做一层转换。`flattenAndSort` 用点号拼接嵌套键，将空值转成空串，并在实现中使用 `Array.prototype.toSorted`。对 `cloneDeep`、`isEqual` 先按实际数据验证类型、对象标识和循环引用语义。
- 需要 SHA-256 的 Base64 输出时，`sha256Base64` 接收文本并返回 Promise，依赖 `TextEncoder`、`crypto.subtle` 和 `btoa`。`uuid` 使用 `Math.random`，用于普通标识，安全令牌需使用密码学随机源。

排错时在目标项目跑现有的类型检查、构建或测试。涉及浏览器接口时，在实际页面验证用户交互、权限或跨域条件。改动本包时可运行 `pnpm --filter @mt-kit/utils build`，它生成 Webpack UMD 和 TypeScript ESM／声明两套产物。
