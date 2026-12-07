/**
 * 引入独立的 Axios 请求实例类型。
 */
import type {
  AxiosInstance
} from "axios";

/**
 * 引入请求拦截器的回调配置类型。
 */
import type {
  RequestInterceptorConfig
} from "../../types";

/**
 * 将包公开的请求回调接到当前 Axios 实例。
 */
export default function registerRequestInterceptor(

    /**
     * 接收执行请求和管理拦截器的 Axios 实例。
     */
    instance: AxiosInstance,
    {

      /**
       * 取出请求配置成功和失败时的可选处理函数。
       */
      fulfilled, rejected
    }: RequestInterceptorConfig = {}
): void {

  /**
   * 交由 Axios 在发送请求前调用对应的成功或失败处理函数。
   */
  instance.interceptors.request.use(fulfilled, rejected);
}
