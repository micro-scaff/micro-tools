/**
 * 从 `../types` 导入业务响应转换的配置类型、响应拦截器的回调配置类型。
 * 从 `./transform-response` 导入按 raw、body 或 data 规则转换原始响应。
 */
import type {
  DefaultResponseInterceptorOptions,
  ResponseInterceptorConfig
} from "../types";
import transformResponse from "./transform-response";

/**
 * 提取已声明的响应成功回调类型。
 */
type TResponseHandler = NonNullable<ResponseInterceptorConfig["fulfilled"]>;

/**
 * 按回调身份记录包内的默认转换，同时允许未使用的回调被释放。
 */
const defaultHandlers = new WeakSet<TResponseHandler>();

/**
 * 为注册模块识别需要保护原始响应边界的默认回调。
 */
function isDefaultResponseHandler(handler: TResponseHandler | undefined): handler is TResponseHandler {

  /**
   * 确认回调存在且由当前预设创建。
   */
  return handler !== undefined && defaultHandlers.has(handler);
}

/**
 * 根据业务状态和数据提取规则创建默认响应拦截器。
 */
export default function defaultResponseInterceptor(options: DefaultResponseInterceptorOptions = {}): ResponseInterceptorConfig {

  /**
   * 为 Axios 响应成功链构造转换回调。
   */
  const fulfilled: TResponseHandler = response => {

    /**
     * 使用当前预设配置转换原始响应。
     */
    return transformResponse(response, options);
  };

  /**
   * 登记回调，使注册时可以区分默认转换和自定义回调。
   */
  defaultHandlers.add(fulfilled);

  /**
   * 返回可注册的响应拦截器配置。
   */
  return {

    /**
     * 提供成功时的响应转换函数。
     */
    fulfilled
  };
}

/**
 * 汇总识别由默认响应预设创建的回调。
 */
export { isDefaultResponseHandler };
