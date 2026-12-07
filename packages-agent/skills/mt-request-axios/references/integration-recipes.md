# 接入配方

按[外部项目使用约定](external-usage.md)确认安装方式。示例地址和请求体按项目接口调整，后续示例使用这里创建的 `client`。

## 基础实例和请求

```ts
import RequestClient, { type RequestClientOptions } from "@mt-kit/request-axios";

const options: RequestClientOptions = {
  baseURL: "/api",
  timeout: 10_000,
  paramsSerializer: "brackets"
};
const client = new RequestClient(options);

/**
 * 第二个参数直接传查询对象，第三个参数传单次请求配置。
 */
const users = await client.get<{ id: number }[]>("/users", { page: 1 }, { timeout: 3000 });

/**
 * DELETE 的查询参数放在配置中，第二个参数留给请求体。
 */
await client.delete("/users/42", undefined, { params: { notify: true } });
```

## 上传和下载

```ts
function uploadAvatar(file: File) {
  return client.upload("/upload", { file, bizType: "avatar" });
}

/**
 * 第三方签名 URL 使用独立客户端，按签名要求传入请求头。
 */
const uploadClient = new RequestClient();
function uploadToSignedUrl(signedUrl: string, file: File, headers?: Record<string, string>) {
  return uploadClient.upload(signedUrl, { file }, { method: "put", headers });
}

const blob = await client.download("/export");

/**
 * POST 下载把请求体放在配置的 data 中。
 */
const response = await client.download("/export", {
  method: "post",
  data: { ids: [1, 2] },
  responseReturn: "raw"
});

const filenameHeader = response.headers["content-disposition"];
```

## 取消请求

```ts
import { axios } from "@mt-kit/request-axios";

const controller = new AbortController();
const pending = client.get("/users", undefined, { signal: controller.signal });
controller.abort();

try {
  await pending;
} catch (error) {
  if (!axios.isCancel(error)) {
    throw error;
  }
}
```

已有 Axios `CancelToken` 的接入可改用 `const source = axios.CancelToken.source()`，将 `{ cancelToken: source.token }` 传给同一配置参数，并调用 `source.cancel()`。
