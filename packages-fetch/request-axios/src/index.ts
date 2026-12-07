/**
 * 公开用于创建实例和识别取消的 Axios 接口。
 */
export { default as axios } from "axios";

/**
 * 汇总包入口公开的字段和状态枚举。
 */
export {

  /**
   * 汇总默认业务响应字段枚举、鉴权和成功判断使用的状态枚举。
   */
  Field,
  Status
} from "./enum";

/**
 * 汇总供包调用方导入的公开配置和数据类型。
 */
export type {

  /**
   * 汇总鉴权错误判断的配置类型。
   */
  AuthenticateResponseInterceptorOptions,

  /**
   * 汇总业务响应转换的配置类型。
   */
  DefaultResponseInterceptorOptions,

  /**
   * 汇总错误提示文案的配置类型。
   */
  ErrorMessageResponseInterceptorOptions,

  /**
   * 汇总业务响应体的通用接口。
   */
  HttpResponse,

  /**
   * 汇总错误提示配置保留的公开接口名称。
   */
  IErrorMessageResponseInterceptorOptions,

  /**
   * 汇总接收提示文案和原始错误的回调类型。
   */
  MakeErrorMessageFn,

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
  RequestContentType,

  /**
   * 汇总请求拦截器的回调配置类型。
   */
  RequestInterceptorConfig,

  /**
   * 汇总携带扩展请求配置的 Axios 响应类型。
   */
  RequestResponse,

  /**
   * 汇总响应拦截器的回调配置类型。
   */
  ResponseInterceptorConfig,

  /**
   * 汇总鉴权配置保留的公开类型名称。
   */
  TAuthenticateResponseInterceptorOptions,

  /**
   * 汇总由文件和附加字段组成的上传数据类型。
   */
  UploadData
} from "./types";

/**
 * 公开为非空令牌添加 Bearer 前缀。
 */
export { formatToken } from "./util";

/**
 * 汇总包入口公开的三个响应拦截器预设。
 */
export {

  /**
   * 汇总创建处理鉴权失败与令牌刷新的响应拦截器。
   */
  authenticateResponseInterceptor,

  /**
   * 汇总创建转换业务响应的默认拦截器。
   */
  defaultResponseInterceptor,

  /**
   * 汇总创建调用错误提示回调的响应拦截器。
   */
  errorMessageResponseInterceptor
} from "./preset-interceptors";

/**
 * 公开负责请求配置、拦截器注册和文件传输的客户端。
 */
export { RequestClient as default } from "./request-client";
