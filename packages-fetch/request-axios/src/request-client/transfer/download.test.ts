/**
 * 从 `axios` 导入Axios 单次请求的配置类型。
 * 从 `vitest` 导入在每个用例之前准备隔离的测试状态、组织同一功能的测试用例、对请求结果和副作用进行断言、定义单个或参数化的测试用例、创建替身函数和监视真实调用。
 */
import type {
  AxiosRequestConfig
} from "axios";
import {
  beforeEach,
  describe,
  expect,
  it,
  vi
} from "vitest";

/**
 * 引入创建使用统一请求流程的下载方法。
 */
import createDownload from "./download";

/**
 * 组织 download 的用例并共享必要的测试准备。
 */
describe("download", () => {

  /**
   * 准备本用例要使用或观测的 `download`。
   */
  let download: ReturnType<typeof createDownload>;

  /**
   * 准备可模拟网络成功和失败的请求方法。
   */
  const mockAxiosInstance = {

    /**
     * 记录该依赖的调用和参数，以便逐项验证副作用。
     */
    request: vi.fn()

  /**
   * 容许只实现传输函数实际使用的方法的测试替身。
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } as any;

  /**
   * 为每个用例准备独立的实例或替身。
   */
  beforeEach(() => {

    /**
     * 通过公开方法触发本用例要观察的行为。
     */
    download = createDownload(mockAxiosInstance);
  });

  /**
   * 验证「创建下载方法」场景。
   */
  it("创建下载方法", () => {

    /**
     * 验证返回值具备约定的 JavaScript 类型。
     */
    expect(download).toBeTypeOf("function");
  });

  /**
   * 验证「下载文件并返回 Blob」场景。
   */
  it("下载文件并返回 Blob", async () => {

    /**
     * 设置本用例使用的请求地址。
     */
    const url = "https://example.com/file";

    /**
     * 构造浏览器可用的二进制文件数据作为请求或响应样本。
     */
    const mockBlob = new Blob([

      /**
       * 提供本用例用于区分场景或构造数据的文本。
       */
      "file content"

    /**
     * 给模拟文件或响应追加该用例需要的元数据。
     */
    ], {

      /**
       * 为模拟文件指定 MIME 类型。
       */
      type: "text/plain"
    });

    /**
     * 准备预期由请求或下载方法返回的响应。
     */
    const mockResponse: Blob = mockBlob;

    /**
     * 为下一次模拟调用设置成功结果。
     */
    mockAxiosInstance.request.mockResolvedValueOnce(mockResponse);

    /**
     * 通过公开方法触发本用例要观察的行为。
     */
    const result = await download(url);

    /**
     * 验证返回值仍是预期的原始类型。
     */
    expect(result).toBeInstanceOf(Blob);

    /**
     * 比较结构或调用参数，确认结果完整保留。
     */
    expect(result).toEqual(mockBlob);

    /**
     * 核对委托调用收到原地址、数据和配置。
     */
    expect(mockAxiosInstance.request).toHaveBeenCalledWith(url, {

      /**
       * 指定或检查本用例使用的 HTTP 方法。
       */
      method: "get",

      /**
       * 设置或核对 Axios 读取响应内容的方式。
       */
      responseType: "blob",

      /**
       * 指定调用方期待得到的响应形式。
       */
      responseReturn: "body"
    });
  });

  /**
   * 验证「raw 模式保留完整响应」场景。
   */
  it("raw 模式保留完整响应", async () => {

    /**
     * 设置本用例使用的请求地址。
     */
    const url = "https://example.com/file";

    /**
     * 准备预期由请求或下载方法返回的响应。
     */
    const mockResponse = {

      /**
       * 提供模拟响应或请求方法使用的配置。
       */
      config: {},

      /**
       * 使用预设数据作为请求体或模拟响应体。
       */
      data: new Blob([

        /**
         * 提供本用例用于区分场景或构造数据的文本。
         */
        "file content"
      ]),

      /**
       * 设置或检查本用例相关的 HTTP 请求头或响应头。
       */
      headers: {},

      /**
       * 指定或检查模拟响应的 HTTP 状态码。
       */
      status: 200,

      /**
       * 设置对应状态码的状态文本。
       */
      statusText: "OK"
    };

    /**
     * 为下一次模拟调用设置成功结果。
     */
    mockAxiosInstance.request.mockResolvedValueOnce(mockResponse);

    /**
     * 通过公开方法触发本用例要观察的行为。
     */
    const result = await download(url, {

      /**
       * 指定调用方期待得到的响应形式。
       */
      responseReturn: "raw"
    });

    /**
     * 断言值或对象引用保持一致。
     */
    expect(result).toBe(mockResponse);

    /**
     * 核对委托调用收到原地址、数据和配置。
     */
    expect(mockAxiosInstance.request).toHaveBeenCalledWith(url, {

      /**
       * 指定或检查本用例使用的 HTTP 方法。
       */
      method: "get",

      /**
       * 设置或核对 Axios 读取响应内容的方式。
       */
      responseType: "blob",

      /**
       * 指定调用方期待得到的响应形式。
       */
      responseReturn: "raw"
    });
  });

  /**
   * 验证「合并自定义配置」场景。
   */
  it("合并自定义配置", async () => {

    /**
     * 设置本用例使用的请求地址。
     */
    const url = "https://example.com/file";

    /**
     * 构造浏览器可用的二进制文件数据作为请求或响应样本。
     */
    const mockBlob = new Blob([

      /**
       * 提供本用例用于区分场景或构造数据的文本。
       */
      "file content"

    /**
     * 给模拟文件或响应追加该用例需要的元数据。
     */
    ], {

      /**
       * 为模拟文件指定 MIME 类型。
       */
      type: "text/plain"
    });

    /**
     * 准备预期由请求或下载方法返回的响应。
     */
    const mockResponse: Blob = mockBlob;

    /**
     * 为下一次模拟调用设置成功结果。
     */
    mockAxiosInstance.request.mockResolvedValueOnce(mockResponse);

    /**
     * 准备调用方显式传入的请求配置。
     */
    const customConfig: Pick<AxiosRequestConfig, "headers"> = {

      /**
       * 设置或检查本用例相关的 HTTP 请求头或响应头。
       */
      headers: {

        /**
         * 配置或检查用于识别模拟结果的自定义头字段。
         */
        "Custom-Header": "value"
      }
    };

    /**
     * 通过公开方法触发本用例要观察的行为。
     */
    const result = await download(url, customConfig);

    /**
     * 验证返回值仍是预期的原始类型。
     */
    expect(result).toBeInstanceOf(Blob);

    /**
     * 比较结构或调用参数，确认结果完整保留。
     */
    expect(result).toEqual(mockBlob);

    /**
     * 核对委托调用收到原地址、数据和配置。
     */
    expect(mockAxiosInstance.request).toHaveBeenCalledWith(url, {

      /**
       * 合并调用方传入的其余配置。
       */
      ...customConfig,

      /**
       * 指定或检查本用例使用的 HTTP 方法。
       */
      method: "get",

      /**
       * 设置或核对 Axios 读取响应内容的方式。
       */
      responseType: "blob",

      /**
       * 指定调用方期待得到的响应形式。
       */
      responseReturn: "body"
    });
  });

  /**
   * 验证「处理网络错误」场景。
   */
  it("处理网络错误", async () => {

    /**
     * 设置本用例使用的请求地址。
     */
    const url = "https://example.com/file";

    /**
     * 为下一次模拟调用设置拒绝原因。
     */
    mockAxiosInstance.request.mockRejectedValueOnce(new Error("网络错误"));

    /**
     * 断言请求以指定错误拒绝。
     */
    await expect(download(url)).rejects.toThrow("网络错误");
  });

  /**
   * 验证「处理空 URL」场景。
   */
  it("处理空 URL", async () => {

    /**
     * 设置本用例使用的请求地址。
     */
    const url = "";

    /**
     * 为下一次模拟调用设置拒绝原因。
     */
    mockAxiosInstance.request.mockRejectedValueOnce(new Error("请求失败，状态码 404"));

    /**
     * 断言请求以指定错误拒绝。
     */
    await expect(download(url)).rejects.toThrow("请求失败，状态码 404");
  });

  /**
   * 验证「处理 null URL」场景。
   */
  it("处理 null URL", async () => {

    /**
     * 设置本用例使用的请求地址。
     */
    const url = null as unknown as string;

    /**
     * 为下一次模拟调用设置拒绝原因。
     */
    mockAxiosInstance.request.mockRejectedValueOnce(new Error("请求失败，状态码 404"));

    /**
     * 断言请求以指定错误拒绝。
     */
    await expect(download(url)).rejects.toThrow("请求失败，状态码 404");
  });
});
