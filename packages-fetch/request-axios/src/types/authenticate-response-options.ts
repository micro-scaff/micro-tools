/**
 * 引入业务响应转换的配置类型。
 */
import type {
  DefaultResponseInterceptorOptions
} from "./default-response-options";

/**
 * 鉴权判断使用业务状态字段和规则，无需提取成功数据。
 */
export type TAuthenticateResponseInterceptorOptions = Omit<DefaultResponseInterceptorOptions, "dataField">;

/**
 * 汇总鉴权错误判断的配置类型。
 */
export type { TAuthenticateResponseInterceptorOptions as AuthenticateResponseInterceptorOptions };
