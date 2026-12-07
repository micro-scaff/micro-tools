/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * 引入 Axios 原始响应类型。
 */
import type {
  AxiosResponse
} from "axios";

/**
 * 引入带有包内扩展项的请求配置类型。
 */
import type {
  RequestClientConfig
} from "./request";

/**
 * 扩展 Axios 响应类型以保留请求配置中的包内字段。
 */
type TRequestResponse<T = any> = AxiosResponse<T> & {

  /**
   * 从原始响应中读取本次请求使用的扩展选项。
   */
  config: RequestClientConfig<T>;
};

/**
 * 定义由业务状态、数据和提示组成的通用响应体。
 */
interface IHttpResponse<T = any> {

  /**
   * 接口返回的业务状态码，成功条件由接口约定和拦截器配置决定。
   */
  code: number;

  /**
   * 保存调用方指定类型的业务数据。
   */
  data: T;

  /**
   * 保存服务端提供的业务提示文案。
   */
  message: string;
}

/**
 * 汇总本模块提供给其他目录的接口。
 */
export type {

  /**
   * 汇总业务响应体的通用接口。
   */
  IHttpResponse as HttpResponse,

  /**
   * 汇总携带扩展请求配置的 Axios 响应类型。
   */
  TRequestResponse as RequestResponse
};
