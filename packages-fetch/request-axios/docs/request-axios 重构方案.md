# request-axios 重构方案

以 [react-ant-design-extra 的包入口](../../../packages-react/react-ant-design-extra/src/index.ts) 和 [类型目录](../../../packages-react/react-ant-design-extra/src/rc-dialog/model/types/index.ts) 为风格参照。包入口显式声明公开导出，功能目录各自汇总对外使用的实现，每个文件负责一件事。

`RequestClient` 继续作为默认导出。现有公开方法、泛型、下载重载、枚举和类型名称均保留，包括已经公开的类型别名。通过解构取得的方法应继续可直接调用。

## 目标目录

```text
src/
├── index.ts
├── request-client/
│   ├── index.ts
│   ├── request-client.ts
│   ├── request-client.test.ts
│   ├── config/
│   │   ├── index.ts
│   │   ├── create-axios-instance.ts
│   │   └── get-params-serializer.ts
│   ├── http/
│   │   ├── index.ts
│   │   ├── request.ts
│   │   ├── get.ts
│   │   ├── post.ts
│   │   ├── put.ts
│   │   └── delete.ts
│   ├── interceptors/
│   │   ├── index.ts
│   │   ├── register-request-interceptor.ts
│   │   └── register-response-interceptor.ts
│   └── transfer/
│       ├── index.ts
│       ├── upload.ts
│       ├── upload.test.ts
│       ├── create-upload-form-data.ts
│       ├── download.ts
│       └── download.test.ts
├── preset-interceptors/
│   ├── index.ts
│   ├── default-response-interceptor.ts
│   ├── default-response-interceptor.test.ts
│   ├── transform-response.ts
│   ├── authenticate-response-interceptor.ts
│   ├── authenticate-response-interceptor.test.ts
│   ├── refresh-token.ts
│   ├── wait-for-refresh-token.ts
│   ├── error-message-response-interceptor.ts
│   ├── error-message-response-interceptor.test.ts
│   └── get-error-message.ts
├── types/
│   ├── index.ts
│   ├── request.ts
│   ├── response.ts
│   ├── interceptor.ts
│   ├── default-response-options.ts
│   ├── authenticate-response-options.ts
│   ├── error-message-response-options.ts
│   └── upload.ts
├── enum/
│   ├── index.ts
│   ├── field.ts
│   └── status.ts
└── util/
    ├── index.ts
    ├── bind-methods.ts
    └── format-token.ts
```

## 文件职责

| 位置 | 职责 |
| --- | --- |
| `request-client/request-client.ts` | 组装 Axios 实例和公开方法。请求执行和文件传输委托给对应模块。 |
| `request-client/config/` | `create-axios-instance.ts` 合并默认配置并创建实例，`get-params-serializer.ts` 解析预置和自定义参数序列化配置。 |
| `request-client/http/` | `request.ts` 执行请求、协调重试并交付结果。每个 HTTP 方法文件只组装对应方法的参数或请求体。 |
| `request-client/interceptors/` | 分别将请求和响应拦截器注册到 Axios。业务状态判断和错误处理位于 `preset-interceptors/`。 |
| `request-client/transfer/` | `upload.ts` 选择 PUT 直传或 POST 表单上传，`create-upload-form-data.ts` 编码表单字段，`download.ts` 组装下载请求并声明返回类型重载。 |
| `preset-interceptors/` | `transform-response.ts` 实现 `raw`、`body`、`data` 转换规则。鉴权拦截器决定是否重试，`refresh-token.ts` 管理共享刷新，`wait-for-refresh-token.ts` 管理单个请求的等待和取消。错误提示拦截器调用回调，`get-error-message.ts` 选择提示文案。 |
| `types/`、`enum/`、`util/` | 分别维护类型定义、枚举和基础工具。根 `index.ts` 决定包的公开 API。 |

功能目录的 `index.ts` 汇总其他目录需要的成员。仅供同一功能使用的实现从同级文件直接导入。例如 `create-upload-form-data.ts` 只由 `upload.ts` 导入。测试放在对应实现旁边，公开 API 的集成测试放在 `request-client.test.ts`。

## 实施顺序

### 第一步 · 目录和风格

- 将原 `request-client/modules/` 拆入 `config/`、`http/`、`interceptors/` 和 `transfer/`，按上表划分职责。
- 拆分类型定义，显式汇总公开导出，沿用仓库现有 ESLint 和 Prettier 规则。独立模块优先使用参照包的具名默认函数写法。
- 将 `utils/` 调整为 `util/`。移除旧常量或工具前先核对全仓引用，错误提示沿用现有对外文案。
- 将原有 31 个测试作为结构整理的回归基线，验证公开入口和生成的声明文件。

### 第二步 · 行为修复

| 问题 | 验收条件 |
| --- | --- |
| 401 重试成功后重复转换 | 通过公开入口验证鉴权拦截器和默认响应拦截器的两种注册顺序。重试成功后返回正确结果，响应只转换一次。 |
| 等待刷新时取消不及时 | 一个请求取消后立即以 Axios 取消错误结束，清理该请求的监听器。同一批其他请求继续等待共享刷新。验证 `AbortSignal` 和已有的 `CancelToken`。 |
| 错误队列持续增长 | 连续失败仍触发错误提示回调并传递原错误，`errorQueue` 不再由预设拦截器自动追加。保留公开字段及既有配置签名。 |
| 业务对象被误当成 Axios 响应 | 请求流程明确区分原始 Axios 响应和已转换结果。业务对象含有 `config`、`data`、`headers`、`status` 时仍按配置完整交付。验证自定义响应拦截器和下载路径。 |

两步分别验证，最终运行包内测试、TypeScript 检查、ESLint 和构建，再从包入口检查运行时导出、类型及下载重载。依赖与锁文件的调整单独评估，目录和风格调整以包内源码为主。
