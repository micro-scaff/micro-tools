/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * 引入 Axios 单次请求的配置类型、创建 Axios 实例时使用的默认配置类型。
 */
import type {
  AxiosRequestConfig,
  CreateAxiosDefaults
} from "axios";

/**
 * 定义请求和实例配置共同支持的包内扩展选项。
 */
interface IExtendOptions<T = any> {

  /**
   * 参数序列化方式。预置的有
   * - brackets: ids[]=1&ids[]=2&ids[]=3
   * - comma: ids=1,2,3
   * - indices: ids[0]=1&ids[1]=2&ids[2]=3
   * - repeat: ids=1&ids=2&ids=3
   */
  paramsSerializer?:

    /**
     * 用不带索引的方括号重复编码数组元素。
     */
    | "brackets"

    /**
     * 把数组元素合并为逗号分隔的单个参数值。
     */
    | "comma"

    /**
     * 在参数名的方括号中保留每个元素的索引。
     */
    | "indices"

    /**
     * 以相同参数名重复传递每个数组元素。
     */
    | "repeat"

    /**
     * 兼容 Axios 原生序列化函数或配置对象。
     */
    | AxiosRequestConfig<T>["paramsSerializer"];

  /**
   * 响应数据的返回方式。
   * - raw: 原始的AxiosResponse，包括headers、status等，不做是否成功请求的检查。
   * - body: 返回响应数据的BODY部分（只会根据status检查请求是否成功，忽略对code的判断，这种情况下应由调用方检查请求是否成功）。
   * - data: 解构响应的BODY数据，只返回其中的data节点数据（会检查status和code是否为成功状态）
   *
   * 默认为 data
   */
  responseReturn?: "body" | "data" | "raw";

  /**
   * 读取当前请求的响应数据状态
   *
   * 有值时，从返回的 data 中读取当前请求的响应数据状态，没有时读取响应的状态码
   */
  // codeStatusField?: string;
}

/**
 * 组合 Axios 单次请求配置和包内扩展项。
 */
type TRequestClientConfig<T = any> = AxiosRequestConfig<T> & IExtendOptions<T>;

/**
 * 枚举包内常用的请求内容类型字面量。
 */
type TRequestContentType =

  /**
   * 表示 UTF-8 编码的 JSON 请求体。
   */
  | "application/json;charset=utf-8"

  /**
   * 表示二进制流请求体。
   */
  | "application/octet-stream;charset=utf-8"

  /**
   * 表示 URL 编码的表单请求体。
   */
  | "application/x-www-form-urlencoded;charset=utf-8"

  /**
   * 表示带有多个部分的表单请求体。
   */
  | "multipart/form-data;charset=utf-8";

/**
 * 组合创建 Axios 实例所需的默认配置和包内扩展项。
 */
type TRequestClientOptions = CreateAxiosDefaults & IExtendOptions;

/**
 * 汇总本模块提供给其他目录的接口。
 */
export type {

  /**
   * 汇总在 Axios 配置上追加的请求选项。
   */
  IExtendOptions,

  /**
   * 汇总带有包内扩展项的请求配置类型。
   */
  TRequestClientConfig as RequestClientConfig,

  /**
   * 汇总创建请求客户端时使用的实例配置类型。
   */
  TRequestClientOptions as RequestClientOptions,

  /**
   * 汇总包内公开的常用请求内容类型。
   */
  TRequestContentType as RequestContentType
};
