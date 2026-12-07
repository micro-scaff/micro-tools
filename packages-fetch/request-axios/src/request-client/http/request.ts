/**
 * 引入独立的 Axios 请求实例类型。
 */
import type {
  AxiosInstance
} from "axios";

/**
 * 从 `../../preset-interceptors/transform-response` 导入按 raw、body 或 data 规则转换原始响应。
 * 从 `../../types` 导入带有包内扩展项的请求配置类型。
 * 从 `../config` 导入将数组编码预设转换为 Axios 序列化配置、根据对象身份识别 Axios 原始响应。
 */
import transformResponse from "../../preset-interceptors/transform-response";
import type {
  RequestClientConfig
} from "../../types";
import {
  getParamsSerializer,
  isRawResponse
} from "../config";

/**
 * 封装需要跨过当前 Axios 拦截器链的内部重试请求。
 */
class RetryRequest extends Error { /**
   * 保存重新发起请求所需的异步回调。
   */
  constructor(public readonly retry: () => Promise<unknown>) {

    /**
     * 初始化内部重试信号的错误基类。
     */
    super("Retry request");
  }
}

/**
 * 发起 Axios 请求，并以调用方指定的结果类型交付响应。
 */
export default async function request<T>(

    /**
     * 接收执行请求和管理拦截器的 Axios 实例。
     */
    instance: AxiosInstance,

    /**
     * 接收请求目标地址。
     */
    url: string,

    /**
     * 接收准备交给 Axios 的请求配置。
     */
    config: RequestClientConfig
): Promise<T> {

  /**
   * 统一捕获响应链传播的失败和内部重试信号。
   */
  try {

    /**
     * 等待 Axios 执行请求及已注册的响应拦截器。
     */
    const response = await instance<unknown, unknown>({

      /**
       * 将调用方指定的地址传给 Axios。
       */
      url,

      /**
       * 保留请求地址、请求头或超时等调用方配置。
       */
      ...config,

      /**
       * 仅在当前请求覆盖序列化配置时生成补丁。
       */
      ...(config.paramsSerializer && {

        /**
         * 将本次请求的参数编码选项转换为 Axios 格式。
         */
        paramsSerializer: getParamsSerializer(config.paramsSerializer)
      })
    });

    /**
     * 只转换原始 Axios 响应，直接交付拦截器已经处理过的结果。
     */
    return (isRawResponse(response) ? transformResponse(response) : response) as T;

  /**
   * 在客户端的请求边界接收拦截器链的拒绝结果。
   */
  } catch (error) {

    /**
     * 识别需要从请求入口重新执行的内部信号。
     */
    if (error instanceof RetryRequest) {

      /**
       * 从请求边界重新进入拦截器链，避免旧链再次处理重试结果。
       */
      return error.retry() as Promise<T>;
    }

    /**
     * 继续传播当前错误，保留错误对象及其上下文。
     */
    throw error;
  }
}

/**
 * 汇总通知请求边界重新发起请求的内部信号。
 */
export { RetryRequest };
