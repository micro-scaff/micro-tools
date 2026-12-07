# @mt-kit/request-axios

[![npm version](https://img.shields.io/npm/v/@mt-kit/request-axios.svg?style=for-the-badge&labelColor=2c3e50&color=3498db&logo=npm&logoColor=white)](https://www.npmjs.com/package/@mt-kit/request-axios)
[![GitHub stars](https://img.shields.io/github/stars/micro-scaff/micro-tools?style=for-the-badge&labelColor=2c3e50&color=e74c3c&logo=github&logoColor=white)](https://github.com/micro-scaff/micro-tools/tree/main/packages-fetch/request-axios)
[![GitHub issues](https://img.shields.io/github/issues/micro-scaff/micro-tools?style=for-the-badge&labelColor=2c3e50&color=27ae60&logo=github&logoColor=white)](https://github.com/micro-scaff/micro-tools/issues)
[![License](https://img.shields.io/github/license/micro-scaff/micro-tools?style=for-the-badge&labelColor=2c3e50&color=9b59b6&logo=opensourceinitiative&logoColor=white)](https://github.com/micro-scaff/micro-tools/blob/main/LICENSE)
[![Documentation](https://img.shields.io/badge/docs-online-blue?style=for-the-badge&labelColor=2c3e50&color=3498db&logoColor=white)](https://micro-scaff.github.io/)

基于 Axios 封装的请求客户端，提供统一的请求拦截、响应处理、错误处理、文件上传下载等功能。

示例中的 `https://api.example.com` 和接口路径需要替换为实际项目的地址。

[Axios 官方文档](https://axios-http.com/zh/) · [源码导读与请求流程](#源码导读)

## 安装

```bash
npm i @mt-kit/request-axios
```

## 特性

- 🚀 基于 Axios，支持所有 Axios 功能
- 🔧 内置请求/响应拦截器
- 🔐 自动 Token 刷新机制
- 📁 文件上传/下载支持
- 🎯 统一的错误处理
- 📦 TypeScript 支持
- 🛠️ 灵活的配置选项

## 快速开始

### 基础用法

```ts
import RequestClient from '@mt-kit/request-axios';

/**
 * 为当前客户端设置 API 地址和默认超时。
 */
const client = new RequestClient({
  baseURL: 'https://api.example.com',
  timeout: 10000
});

/**
 * 按默认 data 模式取得业务数据。
 */
const data = await client.get('/users');
console.log(data);
```

### 客户端配置示例

```ts
import RequestClient, { type RequestClientOptions } from '@mt-kit/request-axios';

const options: RequestClientOptions = {
  baseURL: 'https://api.example.com',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json;charset=utf-8' // 默认 Content-Type
  },
  responseReturn: 'data', // 响应数据返回方式，默认为 'data'
  paramsSerializer: 'brackets' // 参数序列化方式
};

const client = new RequestClient(options);
```

## API 参考

### 包入口与公开类型

| 导出 | 用途 |
| --- | --- |
| `RequestClient`（默认导出） | 通过 `new RequestClient(options?)` 创建独立实例。公开方法可从实例解构后调用。 |
| `axios` | 包内使用的 Axios 接口，可通过 `axios.isCancel`、`axios.isAxiosError` 识别错误，也可使用 `axios.CancelToken`。 |
| `Field` | 业务字段名 `CODE = 'code'`、`DATA = 'data'`、`MESSAGE = 'message'`。 |
| `Status` | 预设使用的 `StatusOk = 200` 和 `StatusUnauthorized = 401`。 |
| `formatToken` | 格式化 Authorization 请求头值。 |
| `defaultResponseInterceptor`、`authenticateResponseInterceptor`、`errorMessageResponseInterceptor` | 创建响应拦截器配置，通过 `addResponseInterceptor` 注册。 |

| TypeScript 类型 | 用途 |
| --- | --- |
| `RequestClientOptions`、`RequestClientConfig<T>` | 实例配置和单次请求配置。配置泛型 `T` 表示请求体类型。 |
| `RequestResponse<T>`、`HttpResponse<T>` | 完整 Axios 响应和业务响应体。前者的 `T` 是响应体类型，后者的 `T` 是 `data` 的类型。 |
| `RequestInterceptorConfig`、`ResponseInterceptorConfig<T, R>` | 请求和响应拦截器回调。响应类型中的 `T` 是原始响应体类型，`R` 是成功回调的返回值类型。 |
| `DefaultResponseInterceptorOptions` | 业务成功规则和数据提取配置。 |
| `AuthenticateResponseInterceptorOptions`、`TAuthenticateResponseInterceptorOptions` | 鉴权工厂内层 `options` 的两个公开名称。 |
| `ErrorMessageResponseInterceptorOptions`、`IErrorMessageResponseInterceptorOptions` | 错误提示工厂内层 `options` 的两个公开名称。 |
| `MakeErrorMessageFn` | 接收提示文案和原始错误的回调类型。 |
| `UploadData` | 上传数据，包含 `file: Blob \| File` 和可选的附加字段。 |
| `RequestContentType` | 常用请求内容类型，包含 `application/json;charset=utf-8`、`application/octet-stream;charset=utf-8`、`application/x-www-form-urlencoded;charset=utf-8`、`multipart/form-data;charset=utf-8`。 |

### RequestClientOptions

实例配置支持 Axios 的 `CreateAxiosDefaults`，包括 `baseURL`、`headers`、`timeout`、`validateStatus` 等。下表列出包内扩展项和设置了默认值的 Axios 选项。

| 参数 | 类型 | 默认值 | 描述 |
|------|------|--------|------|
| `timeout` | `number`（毫秒） | `10000` | 请求超时。 |
| `headers` | Axios 请求头配置 | `Content-Type: application/json;charset=utf-8` | 实例级请求头。上传方法会按传输方式设置自己的默认内容类型。 |
| `responseReturn` | `'raw' \| 'body' \| 'data'` | `'data'` | 响应数据返回方式 |
| `paramsSerializer` | `'brackets' \| 'comma' \| 'indices' \| 'repeat'` 或 Axios 的序列化函数、配置对象 | Axios 默认规则 | 参数序列化方式 |

#### responseReturn 选项详解

- **`raw`** 返回完整的 Axios 响应，包括 `headers`、`status` 和 `data`。Axios 仍按 `validateStatus` 决定 HTTP 响应是否进入成功链。
- **`body`** 在 HTTP 状态为 200–399 时返回完整响应体，跳过业务状态校验。
- **`data`** 在 HTTP 状态为 200–399 时处理响应体。若存在业务状态字段，则按成功规则校验。默认提取 `data`，没有业务状态和数据字段的普通对象、空响应和原始值按原值返回。

#### paramsSerializer 选项详解

以下为数组查询参数的解码形式。实际 URL 会对方括号和逗号进行编码。

- **`'brackets'`**: `ids[]=1&ids[]=2&ids[]=3`
- **`'comma'`**: `ids=1,2,3`
- **`'indices'`**: `ids[0]=1&ids[1]=2&ids[2]=3`
- **`'repeat'`**: `ids=1&ids=2&ids=3`

### 工具函数

#### formatToken

`formatToken(token?: string | null): string | null` 为非空令牌添加 `Bearer` 前缀和一个空格。省略令牌、传入 `null` 或空字符串时返回 `null`。

```ts
import { formatToken } from '@mt-kit/request-axios';

const token = 'your-access-token';

/**
 * 将非空令牌转换为 Authorization 请求头的值。
 */
const authHeader = formatToken(token);

/**
 * 调用方可用 null 判断当前没有可用的令牌。
 */
const emptyToken = formatToken(null);
```

### 自定义拦截器

| 方法 | 回调 | 返回值 |
| --- | --- | --- |
| `addRequestInterceptor(config?: RequestInterceptorConfig)` | `fulfilled(config)` 接收 Axios 请求配置，应返回原配置、修改后的配置或对应 Promise。`rejected(error)` 处理传入请求链的错误。 | `void` |
| `addResponseInterceptor<T>(config?: ResponseInterceptorConfig<T>)` | `fulfilled(response)` 可返回原始响应、转换后的结果或对应 Promise。`rejected(error)` 可返回恢复值，或抛出错误继续失败链。 | `void` |

两个配置对象的 `fulfilled` 和 `rejected` 均可省略。响应回调按注册顺序执行，后续回调接收上一步的结果，因此默认响应转换后，后续成功回调可能直接收到业务数据。

### 内置拦截器

#### defaultResponseInterceptor

处理成功响应，根据配置返回相应数据。

**参数：**

```ts
interface DefaultResponseInterceptorOptions {
  codeField?: string; // 状态码字段名，默认 'code'
  dataField?: string | ((response: Record<string, unknown>) => unknown); // 数据字段名或解析函数，默认 'data'
  code?: number | string | ((code: number | string) => boolean); // 成功状态码，默认 200
}
```

默认读取 `code` 并以 `200` 为业务成功状态。省略 `dataField` 时提取 `data`，显式传入 `dataField: undefined` 时保留完整响应体。

下面两种配置各自适用于一类接口。为同一个客户端注册其中一种。

```ts
import RequestClient, { defaultResponseInterceptor } from '@mt-kit/request-axios';

/**
 * 适用于以 code: 200 表示成功、以 data 承载结果的接口。
 */
const client = new RequestClient();
client.addResponseInterceptor(defaultResponseInterceptor());

/**
 * 适用于以 status: 0 表示成功、以 result 承载结果的接口。
 */
const customClient = new RequestClient();
customClient.addResponseInterceptor(defaultResponseInterceptor({
  codeField: 'status',
  dataField: 'result',
  code: 0
}));
```

#### authenticateResponseInterceptor

处理 401 未授权错误，自动刷新 Token。

**Token 刷新机制：**

1. 检测未授权错误，默认状态为 401。
2. 启用刷新时调用 `doRefreshToken`，同一个客户端的并发请求共享这次刷新。
3. 仍在等待的请求收到新 Token 后更新 `Authorization`，重新发送原请求。
4. 刷新失败、未启用刷新或重试仍未授权时，调用可选的 `doReAuthenticate`。

| 工厂参数 | 必填 | 作用及默认行为 |
| --- | --- | --- |
| `client` | 是 | 发起原请求和重试的客户端。并发刷新按客户端实例共享。 |
| `doRefreshToken` | 是 | `() => Promise<string>`，返回非空的新访问令牌。 |
| `enableRefreshToken` | 否 | 默认 `false`。开启后，符合鉴权失败条件的请求可刷新并重试一次。 |
| `doReAuthenticate` | 否 | `() => Promise<void>`，用于刷新失败、刷新关闭或重试仍未授权时的重新认证。 |
| `formatToken` | 否 | `(token: string) => string \| null`。省略时将新令牌原样写入 `Authorization`。需要 Bearer 前缀时传入包导出的 `formatToken`。 |
| `options.codeField` | 否 | 默认 `'code'`，用于读取前置拦截器抛出的业务响应体状态。标准 Axios HTTP 错误使用 HTTP 状态。 |
| `options.code` | 否 | 默认 `401`，可传数字、字符串或 `(code: number \| string) => boolean`。 |

公开类型 `AuthenticateResponseInterceptorOptions` 对应内层 `options`。等待共享刷新时，单个请求可通过自己的 `signal` 或 `cancelToken` 结束等待。

```ts
import { Field, Status, type AuthenticateResponseInterceptorOptions } from '@mt-kit/request-axios';

const authOptions: AuthenticateResponseInterceptorOptions = {
  codeField: Field.CODE,
  code: Status.StatusUnauthorized
};
```

[基础配置](#基础配置) 展示如何注册鉴权拦截器及实现刷新回调。若接口在 HTTP 200 的响应体中返回业务 401，请使用 `data` 模式，先注册默认响应拦截器，再注册鉴权拦截器。

#### errorMessageResponseInterceptor

处理请求错误，生成友好的错误提示。

| 工厂参数 | 必填 | 作用 |
| --- | --- | --- |
| `errorFn` | 是 | `MakeErrorMessageFn`，接收文案和原始错误。回调后，请求仍以该错误拒绝。 |
| `options.message` | 否 | 覆盖下方示例所列的各类提示。`defaultMsg` 用于未匹配的错误，省略时文案为空字符串。 |
| `client` | 否 | 旧调用方可继续传入的客户端参数。错误提示通过回调交付。 |

公开类型 `ErrorMessageResponseInterceptorOptions` 对应内层 `options`。

**错误处理逻辑：**

1. **请求取消**：如果请求被取消（`axios.isCancel(error)`），以原始取消错误拒绝请求，跳过提示回调
2. **网络错误**：包含 "Network Error" 的错误信息
3. **超时错误**：包含 "timeout" 的错误信息  
4. **状态码错误**：对 Axios 报告的 HTTP 500 和 404 错误使用对应文案，其余情况尝试读取业务状态或错误的 HTTP 状态
   + 400: 请求错误
   + 401: 未授权
   + 403: 禁止访问
   + 404: 资源不存在
   + 408: 请求超时

```ts
import RequestClient, {
  defaultResponseInterceptor,
  errorMessageResponseInterceptor
} from '@mt-kit/request-axios';

const client = new RequestClient();
client.addResponseInterceptor(defaultResponseInterceptor());
client.addResponseInterceptor(errorMessageResponseInterceptor({
  errorFn: message => console.error(message || '请求失败'),
  options: {
    message: {
      networkErrorMsg: '网络异常，请检查您的网络连接后重试。',
      timeoutMsg: '请求超时，请稍后重试。',
      serverErrorMsg: '服务器内部错误，请稍后重试。',
      notFoundMsg: '请求资源不存在，请稍后重试。',
      badRequestMsg: '请求错误，请检查您的输入并重试。',
      unauthorizedMsg: '登录认证过期，请重新登录后继续。',
      forbiddenMsg: '禁止访问，您没有权限访问此资源。',
      requestTimeoutMsg: '请求超时，请稍后重试。',
      defaultMsg: '请求失败，请稍后重试'
    }
  }
}));
```

## 请求方法

### HTTP 方法

`get` 的第二个参数是查询参数，`post`、`put`、`delete` 的第二个参数是请求体。单次请求配置放在第三个参数。

```ts
import type { RequestClientConfig } from '@mt-kit/request-axios';

interface HttpMethods {
  get<T = any, Q = any>(url: string, params?: Q, config?: RequestClientConfig): Promise<T>;
  post<T = any, Q = any>(url: string, data?: Q, config?: RequestClientConfig): Promise<T>;
  put<T = any, Q = any>(url: string, data?: Q, config?: RequestClientConfig): Promise<T>;
  delete<T = any, Q = any>(url: string, data?: Q, config?: RequestClientConfig): Promise<T>;
  request<T>(url: string, config: RequestClientConfig): Promise<T>;
}
```

需要使用其他 Axios 支持的 HTTP 方法时，可通过 `request` 指定 `method`、`data` 和 `params`。

```ts
await client.request<{ id: number }>('/api/users/42', {
  method: 'PATCH',
  data: { name: 'Jane' },
  params: { notify: true }
});
```

本节示例使用[基础配置](#基础配置)创建的 `client`。

### 文件操作

| 方法 | 参数 | 返回 |
| --- | --- | --- |
| `upload<T>(url, data, config?)` | `data.file` 必须为 `File` 或 `Blob`。配置支持 `method: 'post' \| 'put'`，默认 `'post'`，可传 `headers`、`onUploadProgress` 等请求选项。 | `Promise<T>`，按普通请求的响应模式处理。 |
| `download<T = Blob>(url, config?)` | 默认 `method: 'get'`，也可用 `'post'`。查询参数用 `config.params`，POST 请求体用 `config.data`，进度回调用 `onDownloadProgress`。响应类型固定为 `blob`。 | 默认或显式传 `responseReturn: 'body'` 时返回 `Promise<T>`。传 `'raw'` 时返回 `Promise<RequestResponse<T>>`。 |

POST 上传用 `FormData` 发送文件和附加字段，数组字段按 `tags[0]`、`tags[1]` 的形式展开。PUT 仅将文件作为请求体，默认按文件类型设置 `Content-Type`，类型为空时使用 `application/octet-stream`。调用方可在 `config.headers` 中传入签名要求的请求头。

### RequestClientConfig 详解

| 参数 | 类型 | 默认值 | 描述 |
|------|------|--------|------|
| `responseReturn` | `'raw' \| 'body' \| 'data'` | 沿用实例配置 | 响应数据返回方式 |
| `paramsSerializer` | `'brackets' \| 'comma' \| 'indices' \| 'repeat'` 或 Axios 的序列化函数、配置对象 | 沿用实例配置 | 参数序列化方式 |

- 单次请求配置支持 [AxiosRequestConfig](https://axios-http.com/zh/docs/req_config) 的选项，并覆盖对应的实例默认值。
- 通过快捷方法仅传请求配置时，用 `undefined` 占据第二个参数，例如 `client.get('/users', undefined, { timeout: 3000 })`。

### 公开状态字段

| 字段 | 初始值 | 用途 |
| --- | --- | --- |
| `isRefreshing` | `false` | 表示当前客户端是否正在刷新令牌。 |
| `refreshTokenPromise` | `null` | 当前客户端的共享刷新任务，刷新结束后复位。 |
| `refreshTokenQueue` | `[]` | 兼容旧调用方的字段。并发请求等待共享 Promise。 |
| `errorQueue` | `[]` | 兼容旧调用方的字段，可由调用方管理。预设错误提示通过 `errorFn` 通知。 |

## 使用示例

### 基础配置

以下示例在浏览器中为业务请求补充授权头，并按默认响应、鉴权、错误提示的顺序注册响应拦截器。业务接口示例使用 `{ code: 200, data: ... }`，刷新接口返回 `{ accessToken: string }`。后续示例使用这里创建的 `client`。

```ts
import RequestClient, {
  authenticateResponseInterceptor,
  defaultResponseInterceptor,
  errorMessageResponseInterceptor,
  formatToken
} from '@mt-kit/request-axios';

const baseURL = 'https://api.example.com';
const client = new RequestClient({ baseURL, timeout: 10000 });

/**
 * 每次请求都读取当前令牌，重试也会使用刷新后保存的值。
 */
client.addRequestInterceptor({
  fulfilled: config => {
    const authorization = formatToken(localStorage.getItem('accessToken'));
    if (authorization) {
      config.headers.set('Authorization', authorization);
    }
    return config;
  }
});

client.addResponseInterceptor(defaultResponseInterceptor());
client.addResponseInterceptor(authenticateResponseInterceptor({
  client,
  enableRefreshToken: true,
  formatToken,
  doRefreshToken: async () => {
    const refreshToken = localStorage.getItem('refreshToken');
    if (!refreshToken) {
      throw new Error('缺少刷新令牌');
    }

    /**
     * 用单独的请求调用刷新接口，避免重复进入鉴权拦截器。
     */
    const response = await fetch(new URL('/api/refresh-token', baseURL), {
      method: 'POST',
      headers: { Authorization: `Bearer ${refreshToken}` }
    });
    if (!response.ok) {
      throw new Error(`刷新令牌失败，HTTP ${response.status}`);
    }

    const { accessToken }: { accessToken?: unknown } = await response.json();
    if (typeof accessToken !== 'string' || !accessToken) {
      throw new Error('刷新接口未返回有效的 accessToken');
    }

    /**
     * 在重试发送前保存新的访问令牌。
     */
    localStorage.setItem('accessToken', accessToken);
    return accessToken;
  },
  doReAuthenticate: async () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    window.location.assign('/login');
  }
}));
client.addResponseInterceptor(errorMessageResponseInterceptor({
  errorFn: message => console.error(message || '请求失败')
}));
```

### 基础请求

```ts
const users = await client.get('/api/users');
const newUser = await client.post<{ id: number }>('/api/users', {
  name: 'John',
  email: 'john@example.com'
});
const updatedUser = await client.put(`/api/users/${newUser.id}`, { name: 'Jane' });
await client.delete(`/api/users/${newUser.id}`);

/**
 * 查询参数直接传给 get，超时等单次请求配置放在第三个参数。
 */
const results = await client.get('/api/users/search', {
  page: 1,
  limit: 10,
  keyword: 'john'
}, { timeout: 3000 });

/**
 * 同一个实例可为单次请求覆盖数组编码方式。
 */
const selected = await client.get('/api/users', { ids: [1, 2] }, {
  paramsSerializer: 'repeat'
});
```

### 上传与下载

```ts
/**
 * 将 input.files 或拖拽得到的 FileList 传入，每个文件发起一次上传。
 */
async function uploadFiles(files: FileList) {
  return Promise.all(Array.from(files, file => client.upload('/api/upload', { file })));
}

/**
 * 默认只返回 Blob 文件内容。
 */
const blob = await client.download('/api/download/file.pdf');
/**
 * 需要读取响应头时使用 raw 模式，文件内容位于 data。
 */
const { data: file, headers } = await client.download('/api/download/file.pdf', {
  responseReturn: 'raw'
});
```

### 文件获取方式

示例页面包含 `<input id="fileInput" type="file">` 和 `<div id="dropZone">将文件拖到此处</div>`。

```ts
async function uploadFile(file: File) {
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('文件不能超过 10 MB');
  }
  return client.upload('/api/upload', { file });
}

function reportUploadError(error: unknown) {
  console.error(error instanceof Error ? error.message : '文件上传失败');
}

const fileInput = document.querySelector<HTMLInputElement>('#fileInput');
fileInput?.addEventListener('change', () => {
  const file = fileInput.files?.[0];
  if (file) {
    void uploadFile(file).catch(reportUploadError);
  }
});

const dropZone = document.getElementById('dropZone');
/**
 * 阻止浏览器的默认行为，使拖拽区域能接收文件。
 */
dropZone?.addEventListener('dragover', event => event.preventDefault());
dropZone?.addEventListener('drop', event => {
  event.preventDefault();
  if (event.dataTransfer) {
    for (const file of Array.from(event.dataTransfer.files)) {
      void uploadFile(file).catch(reportUploadError);
    }
  }
});
```

## 高级用法

### 请求重试

用 GET 请求演示在网络错误和服务端错误时重试，`maxRetries` 指首次请求之后的最大重试次数。

```ts
import { axios } from '@mt-kit/request-axios';

async function requestWithRetry<T>(
  requestFn: () => Promise<T>,
  maxRetries = 3
): Promise<T> {
  if (!Number.isInteger(maxRetries) || maxRetries < 0) {
    throw new RangeError('maxRetries 必须是非负整数');
  }

  for (let attempt = 0; ; attempt++) {
    try {
      return await requestFn();
    } catch (error) {
      if (axios.isCancel(error) || !axios.isAxiosError(error) || attempt >= maxRetries) {
        throw error;
      }

      const status = error.response?.status;
      if (status !== undefined && (status < 500 || status >= 600)) {
        throw error;
      }

      /**
       * 随重试次数增加等待时间。
       */
      await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
    }
  }
}

const data = await requestWithRetry(() => client.get('/api/data'));
```

### 请求缓存

此例为同一类型的 GET 结果创建内存缓存，使用包含查询参数的请求地址作为键。

```ts
function createRequestCache<T>() {
  const cache = new Map<string, { data: T }>();

  return async (url: string, requestFn: () => Promise<T>): Promise<T> => {
    const cached = cache.get(url);
    if (cached) {
      return cached.data;
    }

    const data = await requestFn();
    /**
     * 成功后才缓存，失败的请求可再次发起。
     */
    cache.set(url, { data });
    return data;
  };
}

const cachedRequest = createRequestCache<{ id: number }[]>();
const url = '/api/users?page=1';
const users = await cachedRequest(url, () => client.get(url));
```

### 请求取消

使用 `AbortController` 发起可取消的 GET 请求。请求配置放在第三个参数，先发起请求，再取消并等待结果。

```ts
import { axios } from '@mt-kit/request-axios';

const controller = new AbortController();
const pending = client.get('/api/data', undefined, { signal: controller.signal });

/**
 * 在等待请求结果之前触发取消。
 */
controller.abort();

try {
  await pending;
} catch (error) {
  if (!axios.isCancel(error)) {
    throw error;
  }
}
```

已有 `CancelToken` 的调用可以继续从包导出的 Axios 获取取消源。

```ts
import { axios } from '@mt-kit/request-axios';

const source = axios.CancelToken.source();
const pending = client.get('/api/data', undefined, { cancelToken: source.token });

/**
 * 取消使用此 CancelToken 发出的请求。
 */
source.cancel('用户取消请求');

try {
  await pending;
} catch (error) {
  if (!axios.isCancel(error)) {
    throw error;
  }
}
```

## 源码导读

从 [包入口](src/index.ts) 查看公开导出，再从 [RequestClient](src/request-client/request-client.ts) 跟进公开方法的实现。构造函数创建 Axios 实例并绑定实例方法，因此可以解构后直接调用。各目录的 `index.ts` 汇总供其他模块使用的成员，包的公开 API 由根入口决定。

### 请求处理流程

```mermaid
flowchart TD
    Start["调用 RequestClient 方法"]
    Start --> |request / get / post / put / delete| Http["组装或接收请求参数"]
    Start --> |upload| Upload["POST FormData 或 PUT 文件直传"]
    Start --> |download| Download["GET 或 POST，响应类型设为 Blob"]
    Http --> Request["request.ts 准备单次请求配置"]
    Upload --> Request
    Download --> Request
    Request --> Axios["Axios 执行请求拦截器和网络请求"]
    Axios --> Chain["进入响应拦截器链"]
    Chain --> |链成功| Result{"结果仍是 Axios 原始响应？"}
    Result --> |是| Transform["按 raw / body / data 转换"]
    Result --> |否| Resolve["返回给调用方"]
    Transform --> |转换成功| Resolve
    Transform --> |转换失败| Reject["向调用方拒绝 Promise"]
    Chain --> |未恢复的错误| Reject
    Chain --> |鉴权失败且可刷新| Refresh["等待当前客户端共享的 Token 刷新"]
    Refresh --> |刷新成功| Retry["写入新 Authorization，标记已重试"]
    Retry --> |从请求入口重新执行| Request
    Refresh --> |取消当前等待| Cancel["以 Axios CanceledError 拒绝"]
    Refresh --> |刷新失败| Reject
```

- 默认响应拦截器在响应链中只转换 Axios 原始响应。链结束时，`request.ts` 仍能识别原始响应并补做转换。保留原请求配置和响应头引用的响应浅拷贝也会继续转换。自定义拦截器返回的业务对象按原值交付，下载使用同一流程。
- `raw` 保留完整的 Axios 响应，`body` 交付响应体，`data` 按业务状态和字段规则提取数据。上传走普通请求的返回规则，下载默认用 `body` 返回 `Blob`，也可用 `raw` 读取响应头和状态。
- HTTP 401 可由已注册的鉴权拦截器处理。若服务端以 HTTP 200 携带业务 401，使用 `data` 模式并先注册默认响应拦截器，让业务拒绝进入后注册的鉴权回调。
- 未启用刷新或重试仍未授权时，鉴权拦截器调用可选的重新认证回调。刷新期间取消请求只结束该请求的等待。其他请求继续等待共享刷新。错误提示是否触发取决于拦截器的注册顺序，预设错误提示会跳过 Axios 取消错误。

### 文件说明

```text
request-axios/
├── src/                                  # 包源码
│   ├── index.ts                          # 包的公开入口
│   ├── request-client/
│   │   ├── index.ts                      # 客户端入口
│   │   ├── request-client.ts             # 组装实例和公开方法
│   │   ├── request-client.test.ts        # 公开接口集成测试
│   │   ├── config/
│   │   │   ├── index.ts                  # 配置模块入口
│   │   │   ├── create-axios-instance.ts  # 创建 Axios 实例，记录原始响应
│   │   │   └── get-params-serializer.ts   # 解析查询参数序列化配置
│   │   ├── http/
│   │   │   ├── index.ts                  # HTTP 模块入口
│   │   │   ├── request.ts                # 执行请求、转换响应和重试
│   │   │   ├── get.ts                    # 组装 GET 查询参数
│   │   │   ├── post.ts                   # 组装 POST 请求体
│   │   │   ├── put.ts                    # 组装 PUT 请求体
│   │   │   └── delete.ts                 # 组装 DELETE 请求
│   │   ├── interceptors/
│   │   │   ├── index.ts                  # 拦截器注册入口
│   │   │   ├── register-request-interceptor.ts   # 注册请求回调
│   │   │   └── register-response-interceptor.ts  # 注册响应回调并转交重试信号
│   │   └── transfer/
│   │       ├── index.ts                  # 文件传输入口
│   │       ├── upload.ts                 # POST 表单上传或 PUT 直传
│   │       ├── create-upload-form-data.ts # 将上传字段编码成 FormData
│   │       ├── download.ts               # 下载配置与返回类型重载
│   │       ├── upload.test.ts            # 上传测试
│   │       └── download.test.ts          # 下载测试
│   ├── preset-interceptors/
│   │   ├── index.ts                      # 预设拦截器入口
│   │   ├── default-response-interceptor.ts       # 注册用的默认响应转换回调
│   │   ├── default-response-interceptor.test.ts  # 默认响应转换测试
│   │   ├── transform-response.ts         # raw、body、data 转换规则
│   │   ├── authenticate-response-interceptor.ts       # 判断鉴权失败并协调重试
│   │   ├── authenticate-response-interceptor.test.ts  # 鉴权与并发刷新测试
│   │   ├── refresh-token.ts               # 管理共享 Token 刷新
│   │   ├── wait-for-refresh-token.ts      # 等待刷新并处理单个请求的取消
│   │   ├── error-message-response-interceptor.ts       # 调用错误提示回调
│   │   ├── error-message-response-interceptor.test.ts  # 错误提示与取消测试
│   │   └── get-error-message.ts           # 选择错误文案
│   ├── types/
│   │   ├── index.ts                      # 公开类型与兼容别名
│   │   ├── request.ts                    # 请求与实例配置类型
│   │   ├── response.ts                   # 原始响应与业务响应类型
│   │   ├── interceptor.ts                # 拦截器和错误提示回调类型
│   │   ├── default-response-options.ts   # 业务状态和数据提取配置
│   │   ├── authenticate-response-options.ts  # 鉴权状态判断配置
│   │   ├── error-message-response-options.ts # 错误提示配置
│   │   └── upload.ts                     # 文件及附加表单字段类型
│   ├── enum/
│   │   ├── index.ts                      # 枚举入口
│   │   ├── field.ts                      # 业务响应字段名
│   │   └── status.ts                     # 默认成功及未授权状态
│   └── util/
│       ├── index.ts                      # 工具入口
│       ├── bind-methods.ts               # 绑定实例方法，支持解构调用
│       └── format-token.ts               # 生成 Bearer 授权头值
├── stories/                              # Storybook 演示
├── package.json                          # 依赖、脚本和发布入口
├── build.config.ts                       # ESM 与类型声明构建配置
├── tsconfig.json                         # TypeScript 配置
├── README.md                             # 用法、请求流程与文件说明
└── CHANGELOG.md                          # 发布记录
```
