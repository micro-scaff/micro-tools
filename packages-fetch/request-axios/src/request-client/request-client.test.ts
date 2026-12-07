/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * 从 `axios-mock-adapter` 导入拦截 Axios 请求并提供可控响应。
 * 从 `vitest` 导入在每个用例结束后执行清理、在每个用例之前准备隔离的测试状态、组织同一功能的测试用例、对请求结果和副作用进行断言、定义单个或参数化的测试用例、创建替身函数和监视真实调用。
 */
import MockAdapter from "axios-mock-adapter";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from "vitest";

/**
 * 引入创建处理鉴权失败与令牌刷新的响应拦截器、用于创建实例和识别取消的 Axios 接口、创建转换业务响应的默认拦截器、创建调用错误提示回调的响应拦截器、携带扩展请求配置的 Axios 响应类型。
 */
import RequestClient, {
  authenticateResponseInterceptor,
  axios,
  defaultResponseInterceptor,
  errorMessageResponseInterceptor,
  RequestResponse
} from "../index";

/**
 * 组织 requestClient 的用例并共享必要的测试准备。
 */
describe("requestClient", () => {

  /**
   * 声明用例中使用的 Axios 请求适配器。
   */
  let mock: MockAdapter;

  /**
   * 声明当前用例使用的请求客户端。
   */
  let requestClient: RequestClient;

  /**
   * 为每个用例准备独立的实例或替身。
   */
  beforeEach(() => {

    /**
     * 替换 Axios 适配器，测试期间不发送真实网络请求。
     */
    mock = new MockAdapter(axios);

    /**
     * 创建独立客户端，让该用例使用隔离的拦截器和刷新状态。
     */
    requestClient = new RequestClient();
  });

  /**
   * 每个用例结束后撤销替身，隔离后续用例。
   */
  afterEach(() => {

    /**
     * 恢复 Axios 适配器，避免本用例的模拟影响其他用例。
     */
    mock.restore();
  });

  /**
   * 验证「should successfully make a GET request」场景。
   */
  it("should successfully make a GET request", async () => {

    /**
     * 为指定方法和路径设置适配器响应。
     */
    mock.onGet("test/url").reply(200, {

      /**
       * 使用预设数据作为请求体或模拟响应体。
       */
      data: "response"
    });

    /**
     * 通过公开方法触发本用例要观察的行为。
     */
    const response = await requestClient.get<string>("test/url");

    /**
     * 断言值或对象引用保持一致。
     */
    expect(response).toBe("response");
  });

  /**
   * 验证「should successfully make a POST request」场景。
   */
  it("should successfully make a POST request", async () => {

    /**
     * 准备 POST 请求应该提交的数据。
     */
    const postData = {

      /**
       * 用样本字段验证请求体或响应体会完整传递。
       */
      key: "value"
    };

    /**
     * 准备服务端返回给 Axios 的模拟业务数据。
     */
    const mockData = {

      /**
       * 使用预设数据作为请求体或模拟响应体。
       */
      data: "response"
    };

    /**
     * 为指定方法和路径设置适配器响应。
     */
    mock.onPost("/test/post", postData).reply(200, mockData);

    /**
     * 通过公开方法触发本用例要观察的行为。
     */
    const response = await requestClient.post<string>("/test/post", postData);

    /**
     * 断言值或对象引用保持一致。
     */
    expect(response).toBe("response");
  });

  /**
   * 验证「should successfully make a PUT request」场景。
   */
  it("should successfully make a PUT request", async () => {

    /**
     * 准备 PUT 请求应该提交的数据。
     */
    const putData = {

      /**
       * 用样本字段验证请求体或响应体会完整传递。
       */
      key: "updatedValue"
    };

    /**
     * 准备服务端返回给 Axios 的模拟业务数据。
     */
    const mockData = {

      /**
       * 使用预设数据作为请求体或模拟响应体。
       */
      data: "updated response"
    };

    /**
     * 为指定方法和路径设置适配器响应。
     */
    mock.onPut("/test/put", putData).reply(200, mockData);

    /**
     * 通过公开方法触发本用例要观察的行为。
     */
    const response = await requestClient.put<string>("/test/put", putData);

    /**
     * 断言值或对象引用保持一致。
     */
    expect(response).toBe("updated response");
  });

  /**
   * 验证「should successfully make a DELETE request」场景。
   */
  it("should successfully make a DELETE request", async () => {

    /**
     * 准备服务端返回给 Axios 的模拟业务数据。
     */
    const mockData = {

      /**
       * 使用预设数据作为请求体或模拟响应体。
       */
      data: "delete response"
    };

    /**
     * 为指定方法和路径设置适配器响应。
     */
    mock.onDelete("/test/delete").reply(200, mockData);

    /**
     * 通过公开方法触发本用例要观察的行为。
     */
    const response = await requestClient.delete<string>("/test/delete");

    /**
     * 断言值或对象引用保持一致。
     */
    expect(response).toBe("delete response");
  });

  /**
   * 验证「should handle network errors」场景。
   */
  it("should handle network errors", async () => {

    /**
     * 让适配器模拟网络中断。
     */
    mock.onGet("/test/error").networkError();

    /**
     * 执行待验证操作，并保留失败时的断言或清理流程。
     */
    try {

      /**
       * 等待本次异步操作完成后再检查结果。
       */
      await requestClient.get("/test/error");

      /**
       * 断言值或对象引用保持一致。
       */
      expect(true).toBe(false);

    /**
     * 捕获失败结果，检查实际抛出的错误类型和内容。
     */
    } catch (error: any) {

      /**
       * 断言值或对象引用保持一致。
       */
      expect(error.isAxiosError).toBe(true);

      /**
       * 断言值或对象引用保持一致。
       */
      expect(error.message).toBe("Network Error");
    }
  });

  /**
   * 验证「should handle timeout」场景。
   */
  it("should handle timeout", async () => {

    /**
     * 让适配器模拟超时并进入 Axios 的拒绝链。
     */
    mock.onGet("/test/timeout").timeout();

    /**
     * 执行待验证操作，并保留失败时的断言或清理流程。
     */
    try {

      /**
       * 等待本次异步操作完成后再检查结果。
       */
      await requestClient.get("/test/timeout");

      /**
       * 断言值或对象引用保持一致。
       */
      expect(true).toBe(false);

    /**
     * 捕获失败结果，检查实际抛出的错误类型和内容。
     */
    } catch (error: any) {

      /**
       * 断言值或对象引用保持一致。
       */
      expect(error.isAxiosError).toBe(true);

      /**
       * 断言值或对象引用保持一致。
       */
      expect(error.code).toBe("ECONNABORTED");
    }
  });

  /**
   * 验证「should preserve the complete AxiosError for HTTP errors」场景。
   */
  it("should preserve the complete AxiosError for HTTP errors", async () => {

    /**
     * 为指定方法和路径设置适配器响应。
     */
    mock.onGet("/test/http-error").reply(500, {

      /**
       * 设置或检查用于错误回调的提示文案。
       */
      message: "server error"
    });

    /**
     * 核对结果包含本用例关心的字段。
     */
    await expect(requestClient.get("/test/http-error")).rejects.toMatchObject({

      /**
       * 确认 HTTP 错误类型仍由 Axios 标记。
       */
      isAxiosError: true,

      /**
       * 检查原错误继续携带 Axios 响应信息。
       */
      response: {

        /**
         * 使用预设数据作为请求体或模拟响应体。
         */
        data: {

          /**
           * 设置或检查用于错误回调的提示文案。
           */
          message: "server error"
        },

        /**
         * 指定或检查模拟响应的 HTTP 状态码。
         */
        status: 500
      }
    });
  });

  /**
   * 验证「should return undefined for a valid 204 response」场景。
   */
  it("should return undefined for a valid 204 response", async () => {

    /**
     * 为指定方法和路径设置适配器响应。
     */
    mock.onDelete("/test/no-content").reply(204);

    /**
     * 确认空响应按约定返回 undefined。
     */
    await expect(requestClient.delete("/test/no-content")).resolves.toBeUndefined();
  });

  /**
   * 验证「should successfully upload a file」场景。
   */
  it("should successfully upload a file", async () => {

    /**
     * 构造浏览器可用的二进制文件数据作为请求或响应样本。
     */
    const fileData = new Blob([

      /**
       * 提供本用例用于区分场景或构造数据的文本。
       */
      "file contents"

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
     * 为指定方法和路径设置适配器响应。
     */
    mock.onPost("/test/upload").reply(config => {

      /**
       * 向当前替身调用返回用于断言的数据。
       */
      return (config.data instanceof FormData && config.data.has("file")

        /**
         * 进入当前条件为真时采用的响应或注册顺序。
         */
        ? [

          /**
           * 在当前配置或断言中使用已准备的 `200`。
           */
          200,
          {

            /**
             * 使用预设数据作为请求体或模拟响应体。
             */
            data: "file uploaded"
          }
        ]

        /**
         * 提供当前条件为假时采用的响应或注册顺序。
         */
        : [

          /**
           * 在当前配置或断言中使用已准备的 `400`。
           */
          400,
          {

            /**
             * 为无效文件上传构造服务端失败响应。
             */
            error: "Bad Request"
          }
        ]);
    });

    /**
     * 通过公开方法触发本用例要观察的行为。
     */
    const response = await requestClient.upload<string>("/test/upload", {

      /**
       * 传递本用例模拟的上传文件。
       */
      file: fileData
    });

    /**
     * 断言值或对象引用保持一致。
     */
    expect(response).toBe("file uploaded");
  });

  /**
   * 验证「should successfully download a file as a blob」场景。
   */
  it("should successfully download a file as a blob", async () => {

    /**
     * 构造浏览器可用的二进制文件数据作为请求或响应样本。
     */
    const mockFileContent = new Blob([

      /**
       * 提供本用例用于区分场景或构造数据的文本。
       */
      "mock file content"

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
     * 为指定方法和路径设置适配器响应。
     */
    mock.onGet("/test/download").reply(200, mockFileContent);

    /**
     * 通过公开方法触发本用例要观察的行为。
     */
    const res = await requestClient.download("/test/download");

    /**
     * 验证返回值仍是预期的原始类型。
     */
    expect(res).toBeInstanceOf(Blob);
  });
});

/**
 * 组织 公开响应流程 的用例并共享必要的测试准备。
 */
describe("公开响应流程", () => {

  /**
   * 构造拥有 Axios 同名字段的业务数据以检查对象身份判断。
   */
  const businessData = {

    /**
     * 提供模拟响应或请求方法使用的配置。
     */
    config: {},

    /**
     * 使用预设数据作为请求体或模拟响应体。
     */
    data: "业务字段",

    /**
     * 设置或检查本用例相关的 HTTP 请求头或响应头。
     */
    headers: {},

    /**
     * 指定或检查模拟响应的 HTTP 状态码。
     */
    status: 200
  };

  /**
   * 声明用例中使用的 Axios 请求适配器。
   */
  let mock: MockAdapter;

  /**
   * 为每个用例准备独立的实例或替身。
   */
  beforeEach(() => {

    /**
     * 替换 Axios 适配器，测试期间不发送真实网络请求。
     */
    mock = new MockAdapter(axios);
  });

  /**
   * 每个用例结束后撤销替身，隔离后续用例。
   */
  afterEach(() => {

    /**
     * 恢复 Axios 适配器，避免本用例的模拟影响其他用例。
     */
    mock.restore();
  });

  /**
   * 用多组输入重复验证同一条行为约定。
   */
  it.each([

    /**
     * 提供本用例用于区分场景或构造数据的文本。
     */
    "authenticate-first",

    /**
     * 提供本用例用于区分场景或构造数据的文本。
     */
    "default-first"

  /**
   * 定义每个参数组合通用的测试流程。
   */
  ])("401 重试成功只转换一次 (%s)", async order => {

    /**
     * 创建独立客户端，让该用例使用隔离的拦截器和刷新状态。
     */
    const client = new RequestClient();

    /**
     * 记录该依赖的调用和参数，以便逐项验证副作用。
     */
    const doRefreshToken = vi.fn(async () => {

      /**
       * 向当前替身调用返回用于断言的数据。
       */
      return "new-token";
    });

    /**
     * 记录该依赖的调用和参数，以便逐项验证副作用。
     */
    const dataField = vi.fn(response => {

      /**
       * 向当前替身调用返回用于断言的数据。
       */
      return response.data;
    });

    /**
     * 记录该依赖的调用和参数，以便逐项验证副作用。
     */
    const customInterceptor = vi.fn(response => {

      /**
       * 向当前替身调用返回用于断言的数据。
       */
      return response;
    });

    /**
     * 准备本用例要使用或观测的 `authenticate`。
     */
    const authenticate = authenticateResponseInterceptor({

      /**
       * 将本用例使用的客户端传给预设拦截器。
       */
      client,

      /**
       * 提供受测试控制的令牌刷新实现。
       */
      doRefreshToken,

      /**
       * 开启自动刷新以走到本用例验证的路径。
       */
      enableRefreshToken: true
    });

    /**
     * 准备本用例要使用或观测的 `transform`。
     */
    const transform = defaultResponseInterceptor({

      /**
       * 设置可观察的业务数据提取规则。
       */
      dataField
    });

    /**
     * 解构测试需要单独调用或控制的成员。
     */
    const {

      /**
       * 独立取出响应注册和 GET 方法，同时验证方法绑定。
       */
      addResponseInterceptor, get

    /**
     * 从这个客户端解构方法，再通过独立变量调用。
     */
    } = client;

    /**
     * 根据测试参数决定鉴权和默认转换的注册顺序。
     */
    const interceptors = order === "authenticate-first"

      /**
       * 进入当前条件为真时采用的响应或注册顺序。
       */
      ? [

        /**
         * 在当前配置或断言中使用已准备的 `authenticate`。
         */
        authenticate,

        /**
         * 在当前配置或断言中使用已准备的 `transform`。
         */
        transform
      ]

      /**
       * 提供当前条件为假时采用的响应或注册顺序。
       */
      : [

        /**
         * 在当前配置或断言中使用已准备的 `transform`。
         */
        transform,

        /**
         * 在当前配置或断言中使用已准备的 `authenticate`。
         */
        authenticate
      ];

    /**
     * 按当前测试参数或模拟结果执行对应的用例路径。
     */
    for (const interceptor of interceptors) {

      /**
       * 按本用例需要的顺序把响应拦截器接到公开客户端。
       */
      addResponseInterceptor(interceptor);
    }

    /**
     * 按本用例需要的顺序把响应拦截器接到公开客户端。
     */
    addResponseInterceptor({

      /**
       * 提供或提取响应成功时执行的回调。
       */
      fulfilled: customInterceptor
    });

    /**
     * 让该路由仅第一次返回此结果，便于区分初次请求与重试。
     */
    mock.onGet("/refresh").replyOnce(401);

    /**
     * 为指定方法和路径设置适配器响应。
     */
    mock.onGet("/refresh").reply(config => {

      /**
       * 断言值或对象引用保持一致。
       */
      expect(config.headers?.Authorization).toBe("new-token");

      /**
       * 向当前替身调用返回用于断言的数据。
       */
      return [

        /**
         * 在当前配置或断言中使用已准备的 `200`。
         */
        200,
        {

          /**
           * 设置该模拟业务响应的状态码。
           */
          code: 200,

          /**
           * 使用预设数据作为请求体或模拟响应体。
           */
          data: businessData
        }
      ];
    });

    /**
     * 比较结构或调用参数，确认结果完整保留。
     */
    await expect(get("/refresh")).resolves.toEqual(businessData);

    /**
     * 确认这个操作在场景中只触发一次。
     */
    expect(doRefreshToken).toHaveBeenCalledOnce();

    /**
     * 确认这个操作在场景中只触发一次。
     */
    expect(dataField).toHaveBeenCalledOnce();

    /**
     * 确认这个操作在场景中只触发一次。
     */
    expect(customInterceptor).toHaveBeenCalledOnce();

    /**
     * 核对请求、结果或回调记录达到预期数量。
     */
    expect(mock.history.get).toHaveLength(2);
  });

  /**
   * 验证「重试仍返回 401 时只报告实际错误并重新认证一次」场景。
   */
  it("重试仍返回 401 时只报告实际错误并重新认证一次", async () => {

    /**
     * 创建独立客户端，让该用例使用隔离的拦截器和刷新状态。
     */
    const client = new RequestClient();

    /**
     * 记录该依赖的调用和参数，以便逐项验证副作用。
     */
    const doRefreshToken = vi.fn(async () => {

      /**
       * 向当前替身调用返回用于断言的数据。
       */
      return "new-token";
    });

    /**
     * 记录该依赖的调用和参数，以便逐项验证副作用。
     */
    const doReAuthenticate = vi.fn(async () => {

      /**
       * 向当前替身调用返回用于断言的数据。
       */
      return undefined;
    });

    /**
     * 记录该依赖的调用和参数，以便逐项验证副作用。
     */
    const errorFn = vi.fn();

    /**
     * 按本用例需要的顺序把响应拦截器接到公开客户端。
     */
    client.addResponseInterceptor(authenticateResponseInterceptor({

      /**
       * 将本用例使用的客户端传给预设拦截器。
       */
      client,

      /**
       * 提供可观察的重新认证回调。
       */
      doReAuthenticate,

      /**
       * 提供受测试控制的令牌刷新实现。
       */
      doRefreshToken,

      /**
       * 开启自动刷新以走到本用例验证的路径。
       */
      enableRefreshToken: true
    }));

    /**
     * 按本用例需要的顺序把响应拦截器接到公开客户端。
     */
    client.addResponseInterceptor(errorMessageResponseInterceptor({

      /**
       * 将本用例使用的客户端传给预设拦截器。
       */
      client,

      /**
       * 提供可检查调用次数和实参的提示回调。
       */
      errorFn
    }));

    /**
     * 为指定方法和路径设置适配器响应。
     */
    mock.onGet("/invalid-token").reply(401);

    /**
     * 通过公开方法触发本用例要观察的行为。
     */
    const result = await client.get("/invalid-token").catch((error: unknown) => {

      /**
       * 向当前替身调用返回用于断言的数据。
       */
      return error;
    });

    /**
     * 断言值或对象引用保持一致。
     */
    expect(axios.isAxiosError(result)).toBe(true);

    /**
     * 确认只有实际错误触发回调，并核对文案及错误对象。
     */
    expect(errorFn).toHaveBeenCalledExactlyOnceWith("登录认证过期，请重新登录后继续。", result);

    /**
     * 确认这个操作在场景中只触发一次。
     */
    expect(doRefreshToken).toHaveBeenCalledOnce();

    /**
     * 确认这个操作在场景中只触发一次。
     */
    expect(doReAuthenticate).toHaveBeenCalledOnce();

    /**
     * 核对请求、结果或回调记录达到预期数量。
     */
    expect(mock.history.get).toHaveLength(2);
  });

  /**
   * 验证「先执行业务状态判断时可以刷新业务 401」场景。
   */
  it("先执行业务状态判断时可以刷新业务 401", async () => {

    /**
     * 创建独立客户端，让该用例使用隔离的拦截器和刷新状态。
     */
    const client = new RequestClient();

    /**
     * 记录该依赖的调用和参数，以便逐项验证副作用。
     */
    const doRefreshToken = vi.fn(async () => {

      /**
       * 向当前替身调用返回用于断言的数据。
       */
      return "new-token";
    });

    /**
     * 按本用例需要的顺序把响应拦截器接到公开客户端。
     */
    client.addResponseInterceptor(defaultResponseInterceptor());

    /**
     * 按本用例需要的顺序把响应拦截器接到公开客户端。
     */
    client.addResponseInterceptor(authenticateResponseInterceptor({

      /**
       * 将本用例使用的客户端传给预设拦截器。
       */
      client,

      /**
       * 提供受测试控制的令牌刷新实现。
       */
      doRefreshToken,

      /**
       * 开启自动刷新以走到本用例验证的路径。
       */
      enableRefreshToken: true
    }));

    /**
     * 让该路由仅第一次返回此结果，便于区分初次请求与重试。
     */
    mock.onGet("/business-401").replyOnce(200, {

      /**
       * 设置该模拟业务响应的状态码。
       */
      code: 401
    });

    /**
     * 为指定方法和路径设置适配器响应。
     */
    mock.onGet("/business-401").reply(200, {

      /**
       * 设置该模拟业务响应的状态码。
       */
      code: 200,

      /**
       * 使用预设数据作为请求体或模拟响应体。
       */
      data: businessData
    });

    /**
     * 比较结构或调用参数，确认结果完整保留。
     */
    await expect(client.get("/business-401")).resolves.toEqual(businessData);

    /**
     * 确认这个操作在场景中只触发一次。
     */
    expect(doRefreshToken).toHaveBeenCalledOnce();
  });

  /**
   * 用多组输入重复验证同一条行为约定。
   */
  it.each([

    /**
     * 在当前配置或断言中使用已准备的 `false`。
     */
    false,

    /**
     * 在当前配置或断言中使用已准备的 `true`。
     */
    true

  /**
   * 定义每个参数组合通用的测试流程。
   */
  ])("按配置交付原始响应、响应体和业务数据（预设拦截器 %s）", async usePreset => {

    /**
     * 创建独立客户端，让该用例使用隔离的拦截器和刷新状态。
     */
    const client = new RequestClient();

    /**
     * 准备或读取预期保持完整的响应体。
     */
    const body = {

      /**
       * 设置该模拟业务响应的状态码。
       */
      code: 200,

      /**
       * 使用预设数据作为请求体或模拟响应体。
       */
      data: businessData
    };

    /**
     * 按当前测试参数或模拟结果执行对应的用例路径。
     */
    if (usePreset) {

      /**
       * 按本用例需要的顺序把响应拦截器接到公开客户端。
       */
      client.addResponseInterceptor(defaultResponseInterceptor());
    }

    /**
     * 为指定方法和路径设置适配器响应。
     */
    mock.onGet("/body").reply(200, body, {

      /**
       * 配置或检查用于识别模拟结果的自定义头字段。
       */
      "x-result": "ok"
    });

    /**
     * 比较结构或调用参数，确认结果完整保留。
     */
    await expect(client.get("/body")).resolves.toEqual(businessData);

    /**
     * 从调用结果或模拟记录验证该场景的契约。
     */
    await expect(client.get("/body", undefined, {

      /**
       * 指定调用方期待得到的响应形式。
       */
      responseReturn: "body"

    /**
     * 比较结构或调用参数，确认结果完整保留。
     */
    })).resolves.toEqual(body);

    /**
     * 从调用结果或模拟记录验证该场景的契约。
     */
    await expect(client.get("/body", undefined, {

      /**
       * 指定调用方期待得到的响应形式。
       */
      responseReturn: "raw"

    /**
     * 核对结果包含本用例关心的字段。
     */
    })).resolves.toMatchObject({

      /**
       * 使用预设数据作为请求体或模拟响应体。
       */
      data: body,

      /**
       * 设置或检查本用例相关的 HTTP 请求头或响应头。
       */
      headers: {

        /**
         * 配置或检查用于识别模拟结果的自定义头字段。
         */
        "x-result": "ok"
      },

      /**
       * 指定或检查模拟响应的 HTTP 状态码。
       */
      status: 200
    });
  });

  /**
   * 用多组输入重复验证同一条行为约定。
   */
  it.each([

    /**
     * 在当前配置或断言中使用已准备的 `false`。
     */
    false,

    /**
     * 在当前配置或断言中使用已准备的 `true`。
     */
    true

  /**
   * 定义每个参数组合通用的测试流程。
   */
  ])("透传自定义拦截器的返回值（后续预设拦截器 %s）", async usePreset => {

    /**
     * 创建独立客户端，让该用例使用隔离的拦截器和刷新状态。
     */
    const client = new RequestClient();

    /**
     * 按本用例需要的顺序把响应拦截器接到公开客户端。
     */
    client.addResponseInterceptor({

      /**
       * 提供或提取响应成功时执行的回调。
       */
      fulfilled: async () => {

        /**
         * 向当前替身调用返回用于断言的数据。
         */
        return businessData;
      }
    });

    /**
     * 按当前测试参数或模拟结果执行对应的用例路径。
     */
    if (usePreset) {

      /**
       * 按本用例需要的顺序把响应拦截器接到公开客户端。
       */
      client.addResponseInterceptor(defaultResponseInterceptor());
    }

    /**
     * 为指定方法和路径设置适配器响应。
     */
    mock.onGet("/custom").reply(200);

    /**
     * 断言成功值与预期值一致。
     */
    await expect(client.get("/custom")).resolves.toBe(businessData);

    /**
     * 断言成功值与预期值一致。
     */
    await expect(client.download("/custom")).resolves.toBe(businessData);
  });

  /**
   * 验证「下载重载通过请求流程返回 body 和 raw」场景。
   */
  it("下载重载通过请求流程返回 body 和 raw", async () => {

    /**
     * 创建独立客户端，让该用例使用隔离的拦截器和刷新状态。
     */
    const client = new RequestClient();

    /**
     * 解构测试需要单独调用或控制的成员。
     */
    const {

      /**
       * 解构下载方法以检查独立调用和重载。
       */
      download

    /**
     * 从这个客户端解构方法，再通过独立变量调用。
     */
    } = client;

    /**
     * 构造浏览器可用的二进制文件数据作为请求或响应样本。
     */
    const blob = new Blob([

      /**
       * 提供本用例用于区分场景或构造数据的文本。
       */
      "file"
    ]);

    /**
     * 按本用例需要的顺序把响应拦截器接到公开客户端。
     */
    client.addResponseInterceptor(defaultResponseInterceptor());

    /**
     * 为指定方法和路径设置适配器响应。
     */
    mock.onPost("/download").reply(200, blob, {

      /**
       * 配置或检查用于识别模拟结果的自定义头字段。
       */
      "x-file": "test"
    });

    /**
     * 通过公开方法触发本用例要观察的行为。
     */
    const body: Blob = await download("/download", {

      /**
       * 指定或检查本用例使用的 HTTP 方法。
       */
      method: "post"
    });

    /**
     * 通过公开方法触发本用例要观察的行为。
     */
    const raw: RequestResponse<Blob> = await download("/download", {

      /**
       * 指定或检查本用例使用的 HTTP 方法。
       */
      method: "post",

      /**
       * 指定调用方期待得到的响应形式。
       */
      responseReturn: "raw"
    });

    /**
     * 断言值或对象引用保持一致。
     */
    expect(body).toBe(blob);

    /**
     * 断言值或对象引用保持一致。
     */
    expect(raw.data).toBe(blob);

    /**
     * 断言值或对象引用保持一致。
     */
    expect(raw.headers["x-file"]).toBe("test");

    /**
     * 从调用结果或模拟记录验证该场景的契约。
     */
    expect(mock.history.post.every(config => {

      /**
       * 向当前替身调用返回用于断言的数据。
       */
      return config.responseType === "blob";

    /**
     * 断言值或对象引用保持一致。
     */
    })).toBe(true);
  });

  /**
   * 用多组输入重复验证同一条行为约定。
   */
  it.each([

    /**
     * 提供本用例用于区分场景或构造数据的文本。
     */
    "AbortSignal",

    /**
     * 提供本用例用于区分场景或构造数据的文本。
     */
    "CancelToken"

  /**
   * 定义每个参数组合通用的测试流程。
   */
  ])("取消 %s 等待不会影响共享刷新", async mechanism => {

    /**
     * 创建独立客户端，让该用例使用隔离的拦截器和刷新状态。
     */
    const client = new RequestClient();

    /**
     * 创建由测试控制完成时机的刷新 Promise。
     */
    const refresh = Promise.withResolvers<string>();

    /**
     * 记录该依赖的调用和参数，以便逐项验证副作用。
     */
    const doRefreshToken = vi.fn(() => {

      /**
       * 向当前替身调用返回用于断言的数据。
       */
      return refresh.promise;
    });

    /**
     * 准备可主动触发的 AbortSignal 取消来源。
     */
    const controller = new AbortController();

    /**
     * 准备支持 Axios 旧版取消令牌的取消来源。
     */
    const source = axios.CancelToken.source();

    /**
     * 监视 `addEventListener` 的真实调用，检查监听器的注册或移除。
     */
    const addEventListener = vi.spyOn(controller.signal, "addEventListener");

    /**
     * 监视 `removeEventListener` 的真实调用，检查监听器的注册或移除。
     */
    const removeEventListener = vi.spyOn(controller.signal, "removeEventListener");

    /**
     * 监视 `subscribe` 的真实调用，检查监听器的注册或移除。
     */
    const subscribe = vi.spyOn(source.token, "subscribe");

    /**
     * 监视 `unsubscribe` 的真实调用，检查监听器的注册或移除。
     */
    const unsubscribe = vi.spyOn(source.token, "unsubscribe");

    /**
     * 按本用例需要的顺序把响应拦截器接到公开客户端。
     */
    client.addResponseInterceptor(authenticateResponseInterceptor({

      /**
       * 将本用例使用的客户端传给预设拦截器。
       */
      client,

      /**
       * 提供受测试控制的令牌刷新实现。
       */
      doRefreshToken,

      /**
       * 开启自动刷新以走到本用例验证的路径。
       */
      enableRefreshToken: true
    }));

    /**
     * 为指定方法和路径设置适配器响应。
     */
    mock.onGet("/cancel").reply(401);

    /**
     * 让该路由仅第一次返回此结果，便于区分初次请求与重试。
     */
    mock.onGet("/keep").replyOnce(401);

    /**
     * 为指定方法和路径设置适配器响应。
     */
    mock.onGet("/keep").reply(200, {

      /**
       * 使用预设数据作为请求体或模拟响应体。
       */
      data: "kept"
    });

    /**
     * 通过公开方法触发本用例要观察的行为。
     */
    const kept = client.get("/keep");

    /**
     * 通过公开方法触发本用例要观察的行为。
     */
    const canceled = client.get("/cancel", undefined, mechanism === "AbortSignal"

      /**
       * 本轮验证 AbortSignal 时提供中止信号配置。
       */
      ? {

        /**
         * 为该请求指定 AbortSignal。
         */
        signal: controller.signal
      }

      /**
       * 另一轮使用 CancelToken 作为取消来源。
       */
      : {

        /**
         * 为该请求指定 Axios CancelToken。
         */
        cancelToken: source.token
      });

    /**
     * 验证请求以对应的 Axios 错误结束。
     */
    const checkCancellation = expect(canceled).rejects.toSatisfy(axios.isCancel);

    /**
     * 准备本用例要使用或观测的 `subscribeSpy`。
     */
    const subscribeSpy = mechanism === "AbortSignal" ? addEventListener : subscribe;

    /**
     * 准备本用例要使用或观测的 `unsubscribeSpy`。
     */
    const unsubscribeSpy = mechanism === "AbortSignal" ? removeEventListener : unsubscribe;

    /**
     * 执行待验证操作，并保留失败时的断言或清理流程。
     */
    try {

      /**
       * 等待本次异步操作完成后再检查结果。
       */
      await vi.waitFor(() => {

        /**
         * 确认这个操作在场景中只触发一次。
         */
        return expect(subscribeSpy).toHaveBeenCalledOnce();
      });

      /**
       * 按当前测试参数或模拟结果执行对应的用例路径。
       */
      if (mechanism === "AbortSignal") {

        /**
         * 主动取消目标请求，使其在令牌刷新结束前离开等待。
         */
        controller.abort();

      /**
       * 按当前测试参数或模拟结果执行对应的用例路径。
       */
      } else {

        /**
         * 主动取消目标请求，使其在令牌刷新结束前离开等待。
         */
        source.cancel("user canceled");
      }

      /**
       * 等待本次异步操作完成后再检查结果。
       */
      await checkCancellation;

      /**
       * 比较结构或调用参数，确认结果完整保留。
       */
      expect(unsubscribeSpy.mock.calls).toEqual(subscribeSpy.mock.calls);

      /**
       * 断言值或对象引用保持一致。
       */
      expect(client.isRefreshing).toBe(true);

      /**
       * 从调用结果或模拟记录验证该场景的契约。
       */
      expect(mock.history.get.filter(config => {

        /**
         * 向当前替身调用返回用于断言的数据。
         */
        return config.url === "/cancel";

      /**
       * 核对请求、结果或回调记录达到预期数量。
       */
      })).toHaveLength(1);

    /**
     * 即使用例的断言失败也释放被控制的刷新任务。
     */
    } finally {

      /**
       * 完成受控刷新，允许仍在等待的请求继续重试。
       */
      refresh.resolve("new-token");
    }

    /**
     * 断言成功值与预期值一致。
     */
    await expect(kept).resolves.toBe("kept");

    /**
     * 确认这个操作在场景中只触发一次。
     */
    expect(doRefreshToken).toHaveBeenCalledOnce();

    /**
     * 确认对应状态已清理为 null。
     */
    expect(client.refreshTokenPromise).toBeNull();
  });

  /**
   * 支持调用方浅拷贝并修改 Axios 响应。
   */
  it.each([
    false,
    true
  ])("继续转换保留传输元数据的浅拷贝响应（预设拦截器 %s）", async usePreset => {

    /**
     * 建立客户端以检查两种转换入口。
     */
    const client = new RequestClient();

    /**
     * 用自定义拦截器保留 Axios 元数据并替换响应体。
     */
    client.addResponseInterceptor({

      /**
       * 返回修改后的浅拷贝响应。
       */
      fulfilled: response => {

        /**
         * 展开原始对象并提供新的业务响应体。
         */
        return {
          ...response,
          data: {
            code: 200,
            data: "updated"
          }
        };
      }
    });

    /**
     * 分别覆盖显式预设和请求端兜底转换。
     */
    if (usePreset) {

      /**
       * 让默认拦截器接收响应浅拷贝。
       */
      client.addResponseInterceptor(defaultResponseInterceptor());
    }

    /**
     * 给自定义拦截器提供成功响应。
     */
    mock.onGet("/resource").reply(200, {
      data: "original"
    });

    /**
     * 确认调用方取得更新后的业务数据。
     */
    await expect(client.get("/resource")).resolves.toBe("updated");
  });

  /**
   * 验证公开预设可以独立处理实际的 Axios 鉴权错误。
   */
  it("手动调用鉴权回调时返回重试结果", async () => {

    /**
     * 使用带有模拟适配器的客户端执行原请求和重试。
     */
    const client = new RequestClient();

    /**
     * 直接取得启用刷新的公开失败回调。
     */
    const {
      rejected
    } = authenticateResponseInterceptor({
      client,
      doRefreshToken: async () => {
        return "new-token";
      },
      enableRefreshToken: true
    });

    /**
     * 只在第一次调用时模拟未授权。
     */
    mock.onGet("/resource").replyOnce(401);

    /**
     * 提供使用新令牌后可以取得的响应。
     */
    mock.onGet("/resource").reply(200, {
      data: "retried"
    });

    /**
     * 捕获出自 RequestClient 的真实错误，并在响应链外调用鉴权回调。
     */
    const result = await client.get("/resource").catch(error => {
      return rejected?.(error);
    });

    /**
     * 直接调用仍返回重试结果，并且只重试一次。
     */
    expect(result).toBe("retried");
    expect(mock.history.get).toHaveLength(2);
  });

  /**
   * 验证继承客户端时访问器覆盖与方法解构可以同时使用。
   */
  it("保留子类 getter 覆盖，并绑定其他继承方法", async () => {

    /**
     * 定义一个可覆盖公开方法的子类。
     */
    class CustomClient extends RequestClient {}

    /**
     * 使用自有访问器覆盖基类 GET 方法。
     */
    Object.defineProperty(CustomClient.prototype, "get", {
      get() {
        return () => {
          return Promise.resolve("custom");
        };
      }
    });

    /**
     * 继承的 POST 方法仍使用客户端的适配器。
     */
    mock.onPost("/resource").reply(200, {
      data: "posted"
    });

    /**
     * 同时解构子类覆盖和从基类继承的方法。
     */
    const {
      get, post
    } = new CustomClient();

    await expect(get("/resource")).resolves.toBe("custom");
    await expect(post("/resource")).resolves.toBe("posted");
  });
});
