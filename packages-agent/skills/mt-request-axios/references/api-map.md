# API 映射

以下为仓库当前公开 API。接入已有项目时，以项目安装版本的包入口声明为准。

## 包入口

| 导出 | 用途 |
| --- | --- |
| `RequestClient`（默认导出） | `new RequestClient(options?)` 创建独立实例，公开方法支持解构调用。 |
| `axios` | Axios 接口，包括 `isAxiosError`、`isCancel`、`CancelToken`。 |
| `Field` | `CODE = "code"`、`DATA = "data"`、`MESSAGE = "message"`。 |
| `Status` | `StatusOk = 200`、`StatusUnauthorized = 401`。 |
| `formatToken(token?: string \| null)` | 非空字符串返回 `Bearer <token>`，省略、空字符串或 `null` 返回 `null`。 |
| `defaultResponseInterceptor`、`authenticateResponseInterceptor`、`errorMessageResponseInterceptor` | 创建可注册的响应回调，参数见[拦截器配方](interceptor-recipes.md)。 |

公开类型按用途分组：

- 请求配置和内容类型为 `RequestClientOptions`、`RequestClientConfig<T>`、`RequestContentType`。
- `RequestResponse<T>` 表示响应体为 `T` 的完整 Axios 响应，`HttpResponse<T>` 表示业务响应体 `{ code: number, data: T, message: string }`。
- 拦截器类型为 `RequestInterceptorConfig`、`ResponseInterceptorConfig<T, R>`、`MakeErrorMessageFn`。响应配置中的 `T` 是原始响应体类型，`R` 是成功回调的返回值类型。
- 预设选项为 `DefaultResponseInterceptorOptions`、`AuthenticateResponseInterceptorOptions`、`ErrorMessageResponseInterceptorOptions`。兼容名称为 `TAuthenticateResponseInterceptorOptions` 和 `IErrorMessageResponseInterceptorOptions`。
- `UploadData` 要求 `file: Blob | File`，可附带表单字段。

## 实例方法

| 方法 | 用法 |
| --- | --- |
| `request<T>(url, config)` | 统一请求。通过配置指定 `method`、`params` 和 `data`。 |
| `get<T, Q>(url, params?, config?)` | 第二个参数直接接收查询对象。 |
| `post<T, Q>(url, data?, config?)`、`put<T, Q>(url, data?, config?)`、`delete<T, Q>(url, data?, config?)` | 第二个参数接收请求体，查询参数可放在第三个参数的 `params` 内。 |
| `upload<T>(url, data, config?)` | 默认 `method: "post"`，可选 `"put"`。POST 编码文件和附加字段，数组按索引展开。PUT 直传文件内容，采用文件 MIME 类型或 `application/octet-stream`。 |
| `download<T = Blob>(url, config?)` | 默认 `method: "get"`，也支持 `"post"`。可用 `params`、`data`、`onDownloadProgress`，响应类型固定为 Blob。默认 `body` 返回 `Promise<T>`，`raw` 返回 `Promise<RequestResponse<T>>`。 |
| `addRequestInterceptor(config?)`、`addResponseInterceptor<T>(config?)` | 注册 `fulfilled`、`rejected` 回调，两者均可省略。方法返回 `void`。 |

对四种快捷 HTTP 方法仅传配置时，第二个参数用 `undefined` 占位。上传配置可传 `headers`、`onUploadProgress` 和常规请求选项。下载的 `responseReturn` 支持 `body` 和 `raw`。

## 实例和单次请求配置

构造参数支持 Axios 的 `CreateAxiosDefaults`。实例默认 `timeout: 10_000`、`Content-Type: application/json;charset=utf-8`、`responseReturn: "data"`。单次 `RequestClientConfig<T>` 允许传入 Axios 请求配置，并覆盖相应实例默认值。配置中的泛型 `T` 表示请求体类型。

Axios 会先按 `validateStatus` 判断 HTTP 响应是否进入成功链，再按以下模式转换。

- `responseReturn: "raw"` 返回完整 Axios 响应。
- `"body"` 返回完整响应体，转换时检查 HTTP 状态范围 200–399。
- `"data"` 还会在响应包含业务状态时执行成功判断，默认提取 `data`。没有默认业务状态和数据字段的普通对象、空响应及原始值直接返回。自定义拦截器已提取的业务数据继续按原值交付。
- `paramsSerializer` 接受四个预设或 Axios 序列化函数、配置对象。数组编码的解码形式为 `brackets`（`ids[]=1&ids[]=2`）、`comma`（`ids=1,2`）、`indices`（`ids[0]=1&ids[1]=2`）、`repeat`（`ids=1&ids=2`）。

## 公开状态

`isRefreshing` 和 `refreshTokenPromise` 反映当前客户端的共享刷新状态。兼容字段 `refreshTokenQueue` 和 `errorQueue` 初始为空数组。鉴权等待通过共享 Promise 协调，错误提示通过 `errorFn` 交付。
