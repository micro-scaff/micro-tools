/**
 * 引入组织同一功能的测试用例、对请求结果和副作用进行断言、定义单个或参数化的测试用例、创建替身函数和监视真实调用。
 */
import {
  describe,
  expect,
  it,
  vi
} from "vitest";

/**
 * 从 `../request-client` 导入负责请求配置、拦截器注册和文件传输的客户端。
 * 从 `./authenticate-response-interceptor` 导入创建处理鉴权失败与令牌刷新的响应拦截器。
 */
import type {
  RequestClient
} from "../request-client";
import authenticateResponseInterceptor from "./authenticate-response-interceptor";

/**
 * 准备本用例要使用或观测的 `createUnauthorizedError`。
 */
const createUnauthorizedError = (url: string): {

  /**
   * 提供模拟响应或请求方法使用的配置。
   */
  config: Record<string, unknown> & {

    /**
     * 设置或检查本用例相关的 HTTP 请求头或响应头。
     */
    headers: Record<string, null | string>;

    /**
     * 保留第一条请求的地址，以便重试时可以再次发送。
     */
    url: string;
  };

  /**
   * 使用预设数据作为请求体或模拟响应体。
   */
  data: {

    /**
     * 设置该模拟业务响应的状态码。
     */
    code: number;
  };

  /**
   * 指定或检查模拟响应的 HTTP 状态码。
   */
  status: number;

/**
 * 为各个相关用例构造结构一致的未授权错误。
 */
} => {

  /**
   * 向当前替身调用返回用于断言的数据。
   */
  return {

    /**
     * 提供模拟响应或请求方法使用的配置。
     */
    config: {

      /**
       * 设置或检查本用例相关的 HTTP 请求头或响应头。
       */
      headers: {

        /**
         * 设置或核对预期的授权请求头。
         */
        Authorization: "Bearer old-token"
      },

      /**
       * 在当前配置或断言中使用已准备的 `url`。
       */
      url
    },

    /**
     * 使用预设数据作为请求体或模拟响应体。
     */
    data: {

      /**
       * 设置该模拟业务响应的状态码。
       */
      code: 401
    },

    /**
     * 指定或检查模拟响应的 HTTP 状态码。
     */
    status: 401
  };
};

/**
 * 组织 authenticateResponseInterceptor 的用例并共享必要的测试准备。
 */
describe("authenticateResponseInterceptor", () => {

  /**
   * 验证「多个 401 共享一次刷新并使用新 Token 重试」场景。
   */
  it("多个 401 共享一次刷新并使用新 Token 重试", async () => {

    /**
     * 解构测试需要单独调用或控制的成员。
     */
    const {

      /**
       * 取得由测试控制完成时机的 Promise。
       */
      promise: refreshPromise,

      /**
       * 取得用于在断言之后完成异步任务的函数。
       */
      resolve: resolveRefresh

    /**
     * 创建由测试控制完成时机的刷新 Promise。
     */
    } = Promise.withResolvers<string>();

    /**
     * 记录该依赖的调用和参数，以便逐项验证副作用。
     */
    const doRefreshToken = vi.fn(() => {

      /**
       * 向当前替身调用返回用于断言的数据。
       */
      return refreshPromise;
    });

    /**
     * 记录该依赖的调用和参数，以便逐项验证副作用。
     */
    const request = vi.fn(async (_url: string, config: unknown) => {

      /**
       * 向当前替身调用返回用于断言的数据。
       */
      return config;
    });

    /**
     * 构造替身客户端以共享刷新状态并观察重试调用。
     */
    const client = {

      /**
       * 为替身保留与旧版客户端兼容的错误队列。
       */
      errorQueue: [],

      /**
       * 将替身初始化为没有活动的共享刷新。
       */
      isRefreshing: false,

      /**
       * 使用空值初始化替身的共享刷新任务。
       */
      refreshTokenPromise: null,

      /**
       * 保留替身客户端提供的兼容刷新队列。
       */
      refreshTokenQueue: [],

      /**
       * 在当前配置或断言中使用已准备的 `request`。
       */
      request

    /**
     * 将只实现本用例所需成员的替身作为请求客户端传入。
     */
    } as unknown as RequestClient;

    /**
     * 解构测试需要单独调用或控制的成员。
     */
    const {

      /**
       * 提取失败回调以独立验证其行为。
       */
      rejected

    /**
     * 从鉴权预设读取拒绝回调并传入受控的刷新逻辑。
     */
    } = authenticateResponseInterceptor({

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
      enableRefreshToken: true,

      /**
       * 配置令牌转成 Authorization 头部值的方式。
       */
      formatToken: token => {

        /**
         * 向当前替身调用返回用于断言的数据。
         */
        return `Bearer ${token}`;
      }
    });

    /**
     * 通过公开方法触发本用例要观察的行为。
     */
    const first = rejected?.(createUnauthorizedError("/first"));

    /**
     * 通过公开方法触发本用例要观察的行为。
     */
    const second = rejected?.(createUnauthorizedError("/second"));

    /**
     * 刷新函数通过微任务启动，以同时捕获同步 throw 和 rejected Promise。
     */
    await Promise.resolve();

    /**
     * 核对回调次数与预期请求次数相符。
     */
    expect(doRefreshToken).toHaveBeenCalledTimes(1);

    /**
     * 完成受控刷新，允许仍在等待的请求继续重试。
     */
    resolveRefresh("new-token");

    /**
     * 从调用结果或模拟记录验证该场景的契约。
     */
    await expect(Promise.all([

      /**
       * 在当前配置或断言中使用已准备的 `first`。
       */
      first,

      /**
       * 在当前配置或断言中使用已准备的 `second`。
       */
      second

    /**
     * 核对请求、结果或回调记录达到预期数量。
     */
    ])).resolves.toHaveLength(2);

    /**
     * 核对回调次数与预期请求次数相符。
     */
    expect(request).toHaveBeenCalledTimes(2);

    /**
     * 按当前测试参数或模拟结果执行对应的用例路径。
     */
    for (const call of request.mock.calls) {

      /**
       * 从已记录的请求调用中解构待检查的实参。
       */
      const [

        /**
         * 只读取此断言关心的请求配置实参。
         */
        , config

      /**
       * 使用当前模拟请求的实参作为断言输入。
       */
      ] = call;

      /**
       * 断言值或对象引用保持一致。
       */
      expect(Reflect.get(config as object, "__isRetryRequest")).toBe(true);

      /**
       * 核对结果包含本用例关心的字段。
       */
      expect(config).toMatchObject({

        /**
         * 设置或检查本用例相关的 HTTP 请求头或响应头。
         */
        headers: {

          /**
           * 设置或核对预期的授权请求头。
           */
          Authorization: "Bearer new-token"
        }
      });
    }
  });

  /**
   * 验证「刷新失败时所有等待请求都 reject，且只重新认证一次」场景。
   */
  it("刷新失败时所有等待请求都 reject，且只重新认证一次", async () => {

    /**
     * 创建所有等待者应收到的同一个刷新错误。
     */
    const refreshError = new Error("refresh failed");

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
     * 构造替身客户端以共享刷新状态并观察重试调用。
     */
    const client = {

      /**
       * 为替身保留与旧版客户端兼容的错误队列。
       */
      errorQueue: [],

      /**
       * 将替身初始化为没有活动的共享刷新。
       */
      isRefreshing: false,

      /**
       * 使用空值初始化替身的共享刷新任务。
       */
      refreshTokenPromise: null,

      /**
       * 保留替身客户端提供的兼容刷新队列。
       */
      refreshTokenQueue: [],

      /**
       * 记录该依赖的调用和参数，以便逐项验证副作用。
       */
      request: vi.fn()

    /**
     * 将只实现本用例所需成员的替身作为请求客户端传入。
     */
    } as unknown as RequestClient;

    /**
     * 解构测试需要单独调用或控制的成员。
     */
    const {

      /**
       * 提取失败回调以独立验证其行为。
       */
      rejected

    /**
     * 从鉴权预设读取拒绝回调并传入受控的刷新逻辑。
     */
    } = authenticateResponseInterceptor({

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
      doRefreshToken: async () => {

        /**
         * 让已调度的 Promise 微任务先执行一步。
         */
        await Promise.resolve();

        /**
         * 主动抛出测试错误以进入待验证的失败路径。
         */
        throw refreshError;
      },

      /**
       * 开启自动刷新以走到本用例验证的路径。
       */
      enableRefreshToken: true
    });

    /**
     * 通过公开方法触发本用例要观察的行为。
     */
    const first = rejected?.(createUnauthorizedError("/first"));

    /**
     * 通过公开方法触发本用例要观察的行为。
     */
    const second = rejected?.(createUnauthorizedError("/second"));

    /**
     * 等待所有请求结束并保留各自的成功或拒绝结果。
     */
    const results = await Promise.allSettled([

      /**
       * 在当前配置或断言中使用已准备的 `first`。
       */
      first,

      /**
       * 在当前配置或断言中使用已准备的 `second`。
       */
      second
    ]);

    /**
     * 从调用结果或模拟记录验证该场景的契约。
     */
    expect(results.every(result => {

      /**
       * 向当前替身调用返回用于断言的数据。
       */
      return result.status === "rejected" && result.reason === refreshError;

    /**
     * 断言值或对象引用保持一致。
     */
    })).toBe(true);

    /**
     * 核对回调次数与预期请求次数相符。
     */
    expect(doReAuthenticate).toHaveBeenCalledTimes(1);

    /**
     * 确认这个回调在该场景没有执行。
     */
    expect(client.request).not.toHaveBeenCalled();
  });

  /**
   * 验证「刷新函数同步抛错时也会释放刷新状态」场景。
   */
  it("刷新函数同步抛错时也会释放刷新状态", async () => {

    /**
     * 创建所有等待者应收到的同一个刷新错误。
     */
    const refreshError = new Error("synchronous refresh failure");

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
     * 构造替身客户端以共享刷新状态并观察重试调用。
     */
    const client = {

      /**
       * 为替身保留与旧版客户端兼容的错误队列。
       */
      errorQueue: [],

      /**
       * 将替身初始化为没有活动的共享刷新。
       */
      isRefreshing: false,

      /**
       * 使用空值初始化替身的共享刷新任务。
       */
      refreshTokenPromise: null,

      /**
       * 保留替身客户端提供的兼容刷新队列。
       */
      refreshTokenQueue: [],

      /**
       * 记录该依赖的调用和参数，以便逐项验证副作用。
       */
      request: vi.fn()

    /**
     * 将只实现本用例所需成员的替身作为请求客户端传入。
     */
    } as unknown as RequestClient;

    /**
     * 解构测试需要单独调用或控制的成员。
     */
    const {

      /**
       * 提取失败回调以独立验证其行为。
       */
      rejected

    /**
     * 从鉴权预设读取拒绝回调并传入受控的刷新逻辑。
     */
    } = authenticateResponseInterceptor({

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
      doRefreshToken: () => {

        /**
         * 主动抛出测试错误以进入待验证的失败路径。
         */
        throw refreshError;
      },

      /**
       * 开启自动刷新以走到本用例验证的路径。
       */
      enableRefreshToken: true
    });

    /**
     * 断言拒绝仍携带同一个原始错误。
     */
    await expect(rejected?.(createUnauthorizedError("/resource"))).rejects.toBe(refreshError);

    /**
     * 断言值或对象引用保持一致。
     */
    expect(client.isRefreshing).toBe(false);

    /**
     * 确认对应状态已清理为 null。
     */
    expect(client.refreshTokenPromise).toBeNull();

    /**
     * 确认这个操作在场景中只触发一次。
     */
    expect(doReAuthenticate).toHaveBeenCalledOnce();
  });

  /**
   * 验证「支持函数形式的未授权状态判断」场景。
   */
  it("支持函数形式的未授权状态判断", async () => {

    /**
     * 记录该依赖的调用和参数，以便逐项验证副作用。
     */
    const request = vi.fn(async () => {

      /**
       * 向当前替身调用返回用于断言的数据。
       */
      return "retried";
    });

    /**
     * 构造替身客户端以共享刷新状态并观察重试调用。
     */
    const client = {

      /**
       * 为替身保留与旧版客户端兼容的错误队列。
       */
      errorQueue: [],

      /**
       * 将替身初始化为没有活动的共享刷新。
       */
      isRefreshing: false,

      /**
       * 使用空值初始化替身的共享刷新任务。
       */
      refreshTokenPromise: null,

      /**
       * 保留替身客户端提供的兼容刷新队列。
       */
      refreshTokenQueue: [],

      /**
       * 在当前配置或断言中使用已准备的 `request`。
       */
      request

    /**
     * 将只实现本用例所需成员的替身作为请求客户端传入。
     */
    } as unknown as RequestClient;

    /**
     * 解构测试需要单独调用或控制的成员。
     */
    const {

      /**
       * 提取失败回调以独立验证其行为。
       */
      rejected

    /**
     * 从鉴权预设读取拒绝回调并传入受控的刷新逻辑。
     */
    } = authenticateResponseInterceptor({

      /**
       * 将本用例使用的客户端传给预设拦截器。
       */
      client,

      /**
       * 提供受测试控制的令牌刷新实现。
       */
      doRefreshToken: async () => {

        /**
         * 向当前替身调用返回用于断言的数据。
         */
        return "new-token";
      },

      /**
       * 开启自动刷新以走到本用例验证的路径。
       */
      enableRefreshToken: true,

      /**
       * 传入对当前场景有影响的自定义选项。
       */
      options: {

        /**
         * 设置该模拟业务响应的状态码。
         */
        code: status => {

          /**
           * 向当前替身调用返回用于断言的数据。
           */
          return status === 401;
        }
      }
    });

    /**
     * 断言成功值与预期值一致。
     */
    await expect(rejected?.(createUnauthorizedError("/resource"))).resolves.toBe("retried");

    /**
     * 确认这个操作在场景中只触发一次。
     */
    expect(request).toHaveBeenCalledOnce();
  });
});
