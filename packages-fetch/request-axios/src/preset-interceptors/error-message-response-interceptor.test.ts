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
 * 引入用于创建实例和识别取消的 Axios 接口、创建调用错误提示回调的响应拦截器。
 */
import RequestClient, {
  axios,
  errorMessageResponseInterceptor
} from "../index";

/**
 * 组织 errorMessageResponseInterceptor 的用例并共享必要的测试准备。
 */
describe("errorMessageResponseInterceptor", () => {

  /**
   * 验证「连续失败保留原错误并调用提示回调，兼容已有 errorQueue」场景。
   */
  it("连续失败保留原错误并调用提示回调，兼容已有 errorQueue", async () => {

    /**
     * 创建独立客户端，让该用例使用隔离的拦截器和刷新状态。
     */
    const client = new RequestClient();

    /**
     * 记录该依赖的调用和参数，以便逐项验证副作用。
     */
    const errorFn = vi.fn();

    /**
     * 记录该依赖的调用和参数，以便逐项验证副作用。
     */
    const queued = vi.fn();

    /**
     * 预置已有队列项，验证后续错误不会改变这段兼容状态。
     */
    client.errorQueue.push(queued);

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
      errorFn,

      /**
       * 传入对当前场景有影响的自定义选项。
       */
      options: {

        /**
         * 设置或检查用于错误回调的提示文案。
         */
        message: {

          /**
           * 覆盖默认网络异常文案，再验证回调确实使用该配置。
           */
          networkErrorMsg: "请检查网络"
        }
      }
    }));

    /**
     * 按当前测试参数或模拟结果执行对应的用例路径。
     */
    for (let index = 0; index < 3; index++) {

      /**
       * 创建可用于检查引用是否被保留的错误。
       */
      const error = new Error("Network Error");

      /**
       * 从调用结果或模拟记录验证该场景的契约。
       */
      // eslint-disable-next-line no-await-in-loop -- 验证依次失败的请求不累积错误队列。
      await expect(client.get("/failure", undefined, {

        /**
         * 使用自定义适配器控制网络结果。
         */
        adapter: async () => {

          /**
           * 主动抛出测试错误以进入待验证的失败路径。
           */
          throw error;
        }

      /**
       * 断言拒绝仍携带同一个原始错误。
       */
      })).rejects.toBe(error);

      /**
       * 核对本次错误通知对应的文案和原始错误。
       */
      expect(errorFn).toHaveBeenNthCalledWith(index + 1, "请检查网络", error);
    }

    /**
     * 核对回调次数与预期请求次数相符。
     */
    expect(errorFn).toHaveBeenCalledTimes(3);

    /**
     * 比较结构或调用参数，确认结果完整保留。
     */
    expect(client.errorQueue).toEqual([

      /**
       * 在当前配置或断言中使用已准备的 `queued`。
       */
      queued
    ]);
  });

  /**
   * 验证「保留 Axios 取消错误并跳过错误提示」场景。
   */
  it("保留 Axios 取消错误并跳过错误提示", async () => {

    /**
     * 记录该依赖的调用和参数，以便逐项验证副作用。
     */
    const errorFn = vi.fn();

    /**
     * 解构测试需要单独调用或控制的成员。
     */
    const {

      /**
       * 提取失败回调以独立验证其行为。
       */
      rejected

    /**
     * 创建错误提示预设并取得失败回调。
     */
    } = errorMessageResponseInterceptor({

      /**
       * 提供可检查调用次数和实参的提示回调。
       */
      errorFn
    });

    /**
     * 创建可用于检查引用是否被保留的错误。
     */
    const error = new axios.CanceledError();

    /**
     * 断言拒绝仍携带同一个原始错误。
     */
    await expect(rejected?.(error)).rejects.toBe(error);

    /**
     * 确认这个回调在该场景没有执行。
     */
    expect(errorFn).not.toHaveBeenCalled();
  });
});
