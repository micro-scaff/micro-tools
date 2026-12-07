/**
 * 引入独立的 Axios 请求实例类型。
 */
import type {
  AxiosInstance
} from "axios";

/**
 * 从 `../../types` 导入响应拦截器的回调配置类型。
 * 从 `../../preset-interceptors` 导入用于注册默认响应回调和鉴权回调的工具。
 * 从 `../config` 导入根据对象身份识别 Axios 原始响应。
 * 从 `../http` 导入通知请求边界重新发起请求的内部信号。
 */
import type {
  ResponseInterceptorConfig
} from "../../types";
import {
  getRegisteredAuthenticateHandler,
  isDefaultResponseHandler
} from "../../preset-interceptors";
import {
  isRawResponse
} from "../config";
import {
  RetryRequest
} from "../http";

/**
 * 注册一组响应回调，并处理默认转换与内部重试的边界。
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function registerResponseInterceptor<T = any>(

    /**
     * 接收执行请求和管理拦截器的 Axios 实例。
     */
    instance: AxiosInstance,
    {

      /**
       * 取出响应成功和失败时的可选处理函数。
       */
      fulfilled, rejected
    }: ResponseInterceptorConfig<T> = {}
): void {

  /**
   * 为直接注册的鉴权预设启用请求边界重试。
   */
  const handleRejected = rejected && getRegisteredAuthenticateHandler(rejected);

  /**
   * 使用 Axios 的注册顺序接入响应回调。
   */
  instance.interceptors.response.use(

      /**
       * 判断当前成功回调是否为包内默认的响应转换。
       */
      isDefaultResponseHandler(fulfilled)

        /**
         * 为默认转换增加基于响应身份的判断。
         */
        ? response => {

          /**
           * 仅将原始响应交给默认转换，避免再次处理自定义拦截器的结果。
           */
          return isRawResponse(response) ? fulfilled(response) : response;
        }

        /**
         * 按照原有方式注册调用方自定义的成功回调。
         */
        : fulfilled,

      /**
       * 仅在调用方提供失败回调时包装错误分发。
       */
      handleRejected && (error => {

        /**
         * 识别内部重试信号，使它继续抵达请求执行边界。
         */
        if (error instanceof RetryRequest) {

          /**
           * 继续传播当前错误，保留错误对象及其上下文。
           */
          throw error;
        }

        /**
         * 将真实的请求错误交给调用方的失败回调。
         */
        return handleRejected(error);
      })
  );
}
