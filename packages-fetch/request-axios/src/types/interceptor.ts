/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * 引入请求拦截器接收的 Axios 内部配置类型。
 */
import type {
  InternalAxiosRequestConfig
} from "axios";

/**
 * 从 `./request` 导入在 Axios 配置上追加的请求选项。
 * 从 `./response` 导入携带扩展请求配置的 Axios 响应类型。
 */
import type {
  IExtendOptions
} from "./request";
import type {
  RequestResponse
} from "./response";

/**
 * 定义请求发送前的成功和失败回调。
 */
interface IRequestInterceptorConfig {

  /**
   * 在发送前同步或异步调整最终请求配置。
   */
  fulfilled?: (

    /**
     * 为请求回调提供包含 Axios 内部字段和包内选项的配置。
     */
    config: IExtendOptions & InternalAxiosRequestConfig,
  ) =>

    /**
     * 允许同步返回更新后的请求配置。
     */
    | (IExtendOptions & InternalAxiosRequestConfig<any>)

    /**
     * 允许异步准备并返回请求配置。
     */
    | Promise<IExtendOptions & InternalAxiosRequestConfig<any>>;

  /**
   * 允许调用方处理拦截器链中传播的错误。
   */
  rejected?: (error: any) => any;
}

/**
 * 定义响应回调，分别描述输入响应体与转换后结果的类型。
 */
interface IResponseInterceptorConfig<T = any, R = any> {

  /**
   * 在响应成功后转换数据，同时支持异步返回。
   */
  fulfilled?: (

    /**
     * 向响应成功回调提供泛型响应体和 Axios 元数据。
     */
    response: RequestResponse<T>,
  ) => Promise<R> | R;

  /**
   * 允许调用方处理拦截器链中传播的错误。
   */
  rejected?: (error: any) => any;
}

/**
 * 定义同时接收用户提示文案和原始错误的回调。
 */
type TMakeErrorMessageFn = (message: string, error: any) => void;

/**
 * 汇总本模块提供给其他目录的接口。
 */
export type {

  /**
   * 汇总接收提示文案和原始错误的回调类型。
   */
  TMakeErrorMessageFn as MakeErrorMessageFn,

  /**
   * 汇总请求拦截器的回调配置类型。
   */
  IRequestInterceptorConfig as RequestInterceptorConfig,

  /**
   * 汇总响应拦截器的回调配置类型。
   */
  IResponseInterceptorConfig as ResponseInterceptorConfig
};
