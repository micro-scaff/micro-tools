/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * 从 `axios` 导入Axios 单次请求的配置类型、Axios 原始响应类型。
 * 从 `vitest` 导入组织同一功能的测试用例、对请求结果和副作用进行断言、定义单个或参数化的测试用例、创建替身函数和监视真实调用。
 */
import type {
  AxiosRequestConfig,
  AxiosResponse
} from "axios";
import {
  describe,
  expect,
  it,
  vi
} from "vitest";

/**
 * 引入按上传方法选择文件直传或表单上传。
 */
import upload from "./upload";

/**
 * 组织 upload 的用例并共享必要的测试准备。
 */
describe("upload", () => {

  /**
   * 准备可模拟网络成功和失败的请求方法。
   */
  const mockAxiosInstance = {

    /**
     * 记录该依赖的调用和参数，以便逐项验证副作用。
     */
    post: vi.fn()

  /**
   * 容许只实现传输函数实际使用的方法的测试替身。
   */
  } as any;

  /**
   * 验证「缺少文件时拒绝上传」场景。
   */
  it("缺少文件时拒绝上传", async () => {

    /**
     * 断言请求以指定错误拒绝。
     */
    await expect(upload(mockAxiosInstance, "/upload", {} as never)).rejects.toThrow("File is required for upload");
  });

  /**
   * 验证「上传文件并返回响应」场景。
   */
  it("上传文件并返回响应", async () => {

    /**
     * 设置本用例使用的请求地址。
     */
    const url = "https://example.com/upload";

    /**
     * 构造浏览器可用的二进制文件数据作为请求或响应样本。
     */
    const file = new File([

      /**
       * 提供本用例用于区分场景或构造数据的文本。
       */
      "file content"

    /**
     * 指定模拟文件名和自定义的文件元数据。
     */
    ], "test.txt", {

      /**
       * 为模拟文件指定 MIME 类型。
       */
      type: "text/plain"
    });

    /**
     * 准备预期由请求或下载方法返回的响应。
     */
    const mockResponse: AxiosResponse = {

      /**
       * 提供模拟响应或请求方法使用的配置。
       */
      config: {} as any,

      /**
       * 使用预设数据作为请求体或模拟响应体。
       */
      data: {

        /**
         * 用成功标记构造上传响应。
         */
        success: true
      },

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

    (

      /**
       * 将 POST 替身视为 Vitest 模拟函数以设置下一次调用结果。
       */
      mockAxiosInstance.post as unknown as ReturnType<typeof vi.fn>

    /**
     * 为下一次模拟调用设置成功结果。
     */
    ).mockResolvedValueOnce(mockResponse);

    /**
     * 通过公开方法触发本用例要观察的行为。
     */
    const result = await upload(mockAxiosInstance, url, {

      /**
       * 传递本用例模拟的上传文件。
       */
      file
    });

    /**
     * 比较结构或调用参数，确认结果完整保留。
     */
    expect(result).toEqual(mockResponse);

    /**
     * 核对委托调用收到原地址、数据和配置。
     */
    expect(mockAxiosInstance.post).toHaveBeenCalledWith(

        /**
         * 在当前配置或断言中使用已准备的 `url`。
         */
        url,

        /**
         * 核对提交的数据确实为 FormData。
         */
        expect.any(FormData),
        {

          /**
           * 设置或检查本用例相关的 HTTP 请求头或响应头。
           */
          headers: {

            /**
             * 设置或验证该上传场景使用的请求内容类型。
             */
            "Content-Type": "multipart/form-data"
          }
        }
    );
  });

  /**
   * 验证「PUT 上传不会默认公开文件」场景。
   */
  it("PUT 上传不会默认公开文件", async () => {

    /**
     * 构造浏览器可用的二进制文件数据作为请求或响应样本。
     */
    const file = new File([

      /**
       * 提供本用例用于区分场景或构造数据的文本。
       */
      "file content"

    /**
     * 指定模拟文件名和自定义的文件元数据。
     */
    ], "test.txt", {

      /**
       * 为模拟文件指定 MIME 类型。
       */
      type: "text/plain"
    });

    /**
     * 为下一次模拟调用设置成功结果。
     */
    mockAxiosInstance.put = vi.fn().mockResolvedValueOnce({

      /**
       * 用成功标记构造上传响应。
       */
      success: true
    });

    /**
     * 等待本次异步操作完成后再检查结果。
     */
    await upload(mockAxiosInstance, "https://example.com/upload", {

      /**
       * 传递本用例模拟的上传文件。
       */
      file

    /**
     * 传入后续的请求配置或断言选项。
     */
    }, {

      /**
       * 指定或检查本用例使用的 HTTP 方法。
       */
      method: "put"
    });

    /**
     * 核对委托调用收到原地址、数据和配置。
     */
    expect(mockAxiosInstance.put).toHaveBeenCalledWith(

        /**
         * 以模拟上传地址核对 PUT 调用的参数。
         */
        "https://example.com/upload",

        /**
         * 传递本用例模拟的上传文件。
         */
        file,
        {

          /**
           * 设置或检查本用例相关的 HTTP 请求头或响应头。
           */
          headers: {

            /**
             * 设置或验证该上传场景使用的请求内容类型。
             */
            "Content-Type": "text/plain"
          }
        }
    );
  });

  /**
   * 验证「PUT 上传保留显式传入的 ACL」场景。
   */
  it("PUT 上传保留显式传入的 ACL", async () => {

    /**
     * 设置本用例使用的请求地址。
     */
    const url = "https://example.com/upload";

    /**
     * 构造浏览器可用的二进制文件数据作为请求或响应样本。
     */
    const file = new File([

      /**
       * 提供本用例用于区分场景或构造数据的文本。
       */
      "file content"

    /**
     * 为模拟文件提供文件名，并省略显式 MIME 类型。
     */
    ], "test.txt");

    /**
     * 记录该依赖的调用和参数，以便逐项验证副作用。
     */
    mockAxiosInstance.put = vi.fn();

    /**
     * 等待本次异步操作完成后再检查结果。
     */
    await upload(mockAxiosInstance, url, {

      /**
       * 传递本用例模拟的上传文件。
       */
      file

    /**
     * 传入后续的请求配置或断言选项。
     */
    }, {

      /**
       * 指定或检查本用例使用的 HTTP 方法。
       */
      method: "put",

      /**
       * 设置或检查本用例相关的 HTTP 请求头或响应头。
       */
      headers: {

        /**
         * 配置或检查用于识别模拟结果的自定义头字段。
         */
        "x-amz-acl": "public-read"
      }
    });

    /**
     * 核对委托调用收到原地址、数据和配置。
     */
    expect(mockAxiosInstance.put).toHaveBeenCalledWith(url, file, {

      /**
       * 设置或检查本用例相关的 HTTP 请求头或响应头。
       */
      headers: {

        /**
         * 设置或验证该上传场景使用的请求内容类型。
         */
        "Content-Type": "application/octet-stream",

        /**
         * 配置或检查用于识别模拟结果的自定义头字段。
         */
        "x-amz-acl": "public-read"
      }
    });
  });

  /**
   * 验证「合并自定义配置」场景。
   */
  it("合并自定义配置", async () => {

    /**
     * 设置本用例使用的请求地址。
     */
    const url = "https://example.com/upload";

    /**
     * 构造浏览器可用的二进制文件数据作为请求或响应样本。
     */
    const file = new File([

      /**
       * 提供本用例用于区分场景或构造数据的文本。
       */
      "file content"

    /**
     * 指定模拟文件名和自定义的文件元数据。
     */
    ], "test.txt", {

      /**
       * 为模拟文件指定 MIME 类型。
       */
      type: "text/plain"
    });

    /**
     * 准备预期由请求或下载方法返回的响应。
     */
    const mockResponse: AxiosResponse = {

      /**
       * 提供模拟响应或请求方法使用的配置。
       */
      config: {} as any,

      /**
       * 使用预设数据作为请求体或模拟响应体。
       */
      data: {

        /**
         * 用成功标记构造上传响应。
         */
        success: true
      },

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

    (

      /**
       * 将 POST 替身视为 Vitest 模拟函数以设置下一次调用结果。
       */
      mockAxiosInstance.post as unknown as ReturnType<typeof vi.fn>

    /**
     * 为下一次模拟调用设置成功结果。
     */
    ).mockResolvedValueOnce(mockResponse);

    /**
     * 准备调用方显式传入的请求配置。
     */
    const customConfig: Omit<AxiosRequestConfig, "method"> = {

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
    const result = await upload(mockAxiosInstance, url, {

      /**
       * 传递本用例模拟的上传文件。
       */
      file

    /**
     * 带着先前准备的调用方配置执行上传。
     */
    }, customConfig);

    /**
     * 比较结构或调用参数，确认结果完整保留。
     */
    expect(result).toEqual(mockResponse);

    /**
     * 核对委托调用收到原地址、数据和配置。
     */
    expect(mockAxiosInstance.post).toHaveBeenCalledWith(

        /**
         * 在当前配置或断言中使用已准备的 `url`。
         */
        url,

        /**
         * 核对提交的数据确实为 FormData。
         */
        expect.any(FormData),
        {

          /**
           * 设置或检查本用例相关的 HTTP 请求头或响应头。
           */
          headers: {

            /**
             * 设置或验证该上传场景使用的请求内容类型。
             */
            "Content-Type": "multipart/form-data",

            /**
             * 配置或检查用于识别模拟结果的自定义头字段。
             */
            "Custom-Header": "value"
          }
        }
    );
  });

  /**
   * 验证「处理网络错误」场景。
   */
  it("处理网络错误", async () => {

    /**
     * 设置本用例使用的请求地址。
     */
    const url = "https://example.com/upload";

    /**
     * 构造浏览器可用的二进制文件数据作为请求或响应样本。
     */
    const file = new File([

      /**
       * 提供本用例用于区分场景或构造数据的文本。
       */
      "file content"

    /**
     * 指定模拟文件名和自定义的文件元数据。
     */
    ], "test.txt", {

      /**
       * 为模拟文件指定 MIME 类型。
       */
      type: "text/plain"
    });

    (

      /**
       * 将 POST 替身视为 Vitest 模拟函数以设置下一次调用结果。
       */
      mockAxiosInstance.post as unknown as ReturnType<typeof vi.fn>

    /**
     * 为下一次模拟调用设置拒绝原因。
     */
    ).mockRejectedValueOnce(new Error("网络错误"));

    /**
     * 从调用结果或模拟记录验证该场景的契约。
     */
    await expect(upload(mockAxiosInstance, url, {

      /**
       * 传递本用例模拟的上传文件。
       */
      file

    /**
     * 断言请求以指定错误拒绝。
     */
    })).rejects.toThrow("网络错误");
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
     * 构造浏览器可用的二进制文件数据作为请求或响应样本。
     */
    const file = new File([

      /**
       * 提供本用例用于区分场景或构造数据的文本。
       */
      "file content"

    /**
     * 指定模拟文件名和自定义的文件元数据。
     */
    ], "test.txt", {

      /**
       * 为模拟文件指定 MIME 类型。
       */
      type: "text/plain"
    });

    (

      /**
       * 将 POST 替身视为 Vitest 模拟函数以设置下一次调用结果。
       */
      mockAxiosInstance.post as unknown as ReturnType<typeof vi.fn>

    /**
     * 为下一次模拟调用设置拒绝原因。
     */
    ).mockRejectedValueOnce(new Error("请求失败，状态码 404"));

    /**
     * 从调用结果或模拟记录验证该场景的契约。
     */
    await expect(upload(mockAxiosInstance, url, {

      /**
       * 传递本用例模拟的上传文件。
       */
      file

    /**
     * 断言请求以指定错误拒绝。
     */
    })).rejects.toThrow("请求失败，状态码 404");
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
     * 构造浏览器可用的二进制文件数据作为请求或响应样本。
     */
    const file = new File([

      /**
       * 提供本用例用于区分场景或构造数据的文本。
       */
      "file content"

    /**
     * 指定模拟文件名和自定义的文件元数据。
     */
    ], "test.txt", {

      /**
       * 为模拟文件指定 MIME 类型。
       */
      type: "text/plain"
    });

    (

      /**
       * 将 POST 替身视为 Vitest 模拟函数以设置下一次调用结果。
       */
      mockAxiosInstance.post as unknown as ReturnType<typeof vi.fn>

    /**
     * 为下一次模拟调用设置拒绝原因。
     */
    ).mockRejectedValueOnce(new Error("请求失败，状态码 404"));

    /**
     * 从调用结果或模拟记录验证该场景的契约。
     */
    await expect(upload(mockAxiosInstance, url, {

      /**
       * 传递本用例模拟的上传文件。
       */
      file

    /**
     * 断言请求以指定错误拒绝。
     */
    })).rejects.toThrow("请求失败，状态码 404");
  });
});
