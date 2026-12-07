/**
 * 汇总请求模块提供的配置类型或执行逻辑。
 */
export {

  /**
   * 汇总发起单次 Axios 请求并处理响应和重试、通知请求边界重新发起请求的内部信号。
   */
  default as request, RetryRequest
} from "./request";

/**
 * 公开组装 GET 请求。
 */
export { default as get } from "./get";

/**
 * 公开组装 POST 请求。
 */
export { default as post } from "./post";

/**
 * 公开组装 PUT 请求。
 */
export { default as put } from "./put";

/**
 * 公开组装 DELETE 请求。
 */
export { default as deleteRequest } from "./delete";
