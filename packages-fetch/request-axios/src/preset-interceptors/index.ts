/**
 * 公开创建处理鉴权失败与令牌刷新的响应拦截器。
 */
export {
  default as authenticateResponseInterceptor,
  getRegisteredAuthenticateHandler
} from "./authenticate-response-interceptor";

/**
 * 汇总默认响应预设和对应的内部身份检查。
 */
export {

  /**
   * 汇总创建转换业务响应的默认拦截器、识别由默认响应预设创建的回调。
   */
  default as defaultResponseInterceptor, isDefaultResponseHandler
} from "./default-response-interceptor";

/**
 * 公开创建调用错误提示回调的响应拦截器。
 */
export { default as errorMessageResponseInterceptor } from "./error-message-response-interceptor";
