# 拦截器配方

## 默认响应转换

默认的业务成功条件为 `code === 200`，数据字段为 `data`。下面的配置适用于用 `status === 0` 表示成功、以 `result` 承载数据的接口。为同一客户端选择与其接口契约匹配的转换方案。

```ts
import { defaultResponseInterceptor } from "@mt-kit/request-axios";

client.addResponseInterceptor(defaultResponseInterceptor({
  codeField: "status",
  code: 0,
  dataField: "result"
}));
```

`code` 支持数字、字符串或状态判断函数。`dataField` 支持字段名、提取函数或显式的 `undefined`。显式传入 `undefined` 会在校验通过后返回整个响应体。若想跳过业务校验，使用 `responseReturn: "body"`；若需要响应头和状态，使用 `"raw"`。

## 鉴权与错误提示

通常按默认响应转换、鉴权、错误提示的顺序注册。HTTP 401 由鉴权失败回调处理。若 HTTP 200 的响应体中返回业务 401，使用 `data` 模式，并让默认转换先抛出该响应，再进入鉴权回调。鉴权的 `options.codeField` 要与前置转换读取的业务字段一致。

下面的函数接收项目已有的刷新和登出回调。刷新回调应独立调用刷新接口，校验状态和响应，更新项目使用的令牌来源，再返回非空的新访问令牌。

```ts
import RequestClient, {
  authenticateResponseInterceptor,
  defaultResponseInterceptor,
  errorMessageResponseInterceptor,
  Field,
  Status,
  formatToken
} from "@mt-kit/request-axios";

function installResponseInterceptors(
  client: RequestClient,
  refreshAccessToken: () => Promise<string>,
  logout: () => Promise<void>
) {
  client.addResponseInterceptor(defaultResponseInterceptor());
  client.addResponseInterceptor(authenticateResponseInterceptor({
    client,
    enableRefreshToken: true,
    formatToken,
    doRefreshToken: refreshAccessToken,
    doReAuthenticate: logout,
    options: {
      codeField: Field.CODE,
      code: Status.StatusUnauthorized
    }
  }));

  client.addResponseInterceptor(errorMessageResponseInterceptor({
    errorFn: message => console.error(message || "请求失败"),
    options: {
      message: {
        networkErrorMsg: "网络异常",
        timeoutMsg: "请求超时",
        unauthorizedMsg: "登录已过期"
      }
    }
  }));
}
```

- `authenticateResponseInterceptor` 工厂必填 `client`、`doRefreshToken`，`enableRefreshToken` 默认为 `false`。`doReAuthenticate` 是可选的重新认证回调。`formatToken` 省略时将令牌原样写入授权头。内层 `options` 对应 `AuthenticateResponseInterceptorOptions`，`codeField` 默认 `"code"`，`code` 默认 `401`，支持固定状态或谓词。
- 同一个客户端的并发鉴权失败共享 `refreshTokenPromise`。请求使用新令牌重试一次，重试仍未授权时执行可选的重新认证。等待刷新时，`AbortSignal` 和 `CancelToken` 均可独立取消当前请求。
- `errorMessageResponseInterceptor` 工厂必填 `errorFn(message, error)`，`client` 是可选兼容参数。内层 `ErrorMessageResponseInterceptorOptions.message` 支持 `networkErrorMsg`、`timeoutMsg`、`serverErrorMsg`、`notFoundMsg`、`badRequestMsg`、`unauthorizedMsg`、`forbiddenMsg`、`requestTimeoutMsg` 和 `defaultMsg`。未匹配且省略 `defaultMsg` 时文案为空字符串。取消错误会跳过提示，普通错误继续以原错误拒绝。
