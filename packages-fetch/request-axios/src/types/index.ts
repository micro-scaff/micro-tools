/**
 * 汇总鉴权预设的公开类型和兼容名称。
 */
export type {

  /**
   * 汇总鉴权错误判断的配置类型。
   */
  AuthenticateResponseInterceptorOptions,

  /**
   * 汇总鉴权配置保留的公开类型名称。
   */
  TAuthenticateResponseInterceptorOptions
} from "./authenticate-response-options";

/**
 * 公开业务响应转换的配置类型。
 */
export type { DefaultResponseInterceptorOptions } from "./default-response-options";

/**
 * 汇总错误提示预设的公开类型和兼容名称。
 */
export type {

  /**
   * 汇总错误提示文案的配置类型。
   */
  ErrorMessageResponseInterceptorOptions,

  /**
   * 汇总错误提示配置保留的公开接口名称。
   */
  IErrorMessageResponseInterceptorOptions
} from "./error-message-response-options";

/**
 * 汇总请求回调、响应回调和错误回调类型。
 */
export type {

  /**
   * 汇总接收提示文案和原始错误的回调类型。
   */
  MakeErrorMessageFn,

  /**
   * 汇总请求拦截器的回调配置类型。
   */
  RequestInterceptorConfig,

  /**
   * 汇总响应拦截器的回调配置类型。
   */
  ResponseInterceptorConfig
} from "./interceptor";

/**
 * 汇总请求模块提供的配置类型或执行逻辑。
 */
export type {

  /**
   * 汇总带有包内扩展项的请求配置类型。
   */
  RequestClientConfig,

  /**
   * 汇总创建请求客户端时使用的实例配置类型。
   */
  RequestClientOptions,

  /**
   * 汇总包内公开的常用请求内容类型。
   */
  RequestContentType
} from "./request";

/**
 * 汇总业务响应体和原始响应类型。
 */
export type {

  /**
   * 汇总业务响应体的通用接口。
   */
  HttpResponse,

  /**
   * 汇总携带扩展请求配置的 Axios 响应类型。
   */
  RequestResponse
} from "./response";

/**
 * 公开由文件和附加字段组成的上传数据类型。
 */
export type { UploadData } from "./upload";
