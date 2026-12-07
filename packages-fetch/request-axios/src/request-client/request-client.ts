/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * 引入独立的 Axios 请求实例类型。
 */
import type {
  AxiosInstance
} from "axios";

/**
 * 从 `../types` 导入带有包内扩展项的请求配置类型、创建请求客户端时使用的实例配置类型、请求拦截器的回调配置类型、响应拦截器的回调配置类型、由文件和附加字段组成的上传数据类型。
 * 从 `../util` 导入绑定原型方法以支持解构调用。
 * 从 `./config` 导入合并请求默认值并初始化 Axios 实例。
 * 从 `./http` 导入组装 DELETE 请求、组装 GET 请求、组装 POST 请求、组装 PUT 请求、发起单次 Axios 请求并处理响应和重试。
 * 从 `./interceptors` 导入将请求回调注册到 Axios、将响应回调注册到 Axios。
 * 从 `./transfer` 导入创建使用统一请求流程的下载方法、支持选择 HTTP 方法的上传配置类型、按上传方法选择文件直传或表单上传。
 */
import type {
  RequestClientConfig,
  RequestClientOptions,
  RequestInterceptorConfig,
  ResponseInterceptorConfig,
  UploadData
} from "../types";
import {
  bindMethods
} from "../util";
import {
  createAxiosInstance
} from "./config";
import {
  deleteRequest,
  get,
  post,
  put,
  request
} from "./http";
import {
  registerRequestInterceptor,
  registerResponseInterceptor
} from "./interceptors";
import {
  createDownload,
  IUploadRequestConfig,
  upload
} from "./transfer";

/**
 * 对外提供统一的请求、拦截器注册和文件传输接口。
 */
export default class RequestClient { /**
   * 保存由当前客户端独占的 Axios 实例。
   */
  private readonly instance: AxiosInstance;

  /**
   * 以创建函数的结果类型保留下载方法的全部重载。
   */
  public download: ReturnType<typeof createDownload>;

  /**
   * 记录当前客户端是否正在刷新令牌。
   */
  public isRefreshing = false;

  /**
   * 保留旧版公开的令牌回调队列。
   */
  public refreshTokenQueue: ((token: string) => void)[] = [];

  /**
   * 同一刷新周期内，所有 401 请求等待同一个 Promise。
   */
  public refreshTokenPromise: Promise<string> | null = null;

  /**
   * 保留调用方可继续读写的旧版公开错误队列。
   */
  public errorQueue: (() => void)[] = [];

  /**
   * 接受实例级配置并组装公开方法。
   */
  constructor(options: RequestClientOptions = {}) {

    /**
     * 根据调用方配置创建隔离的 Axios 实例。
     */
    this.instance = createAxiosInstance(options);

    /**
     * 让下载方法使用当前客户端的请求流程。
     */
    this.download = createDownload(this);

    /**
     * 绑定原型方法，使所有公开方法可以脱离实例调用。
     */
    bindMethods(this);
  }

  /**
   * 允许调用方注册一组请求回调。
   */
  public addRequestInterceptor(config?: RequestInterceptorConfig): void {

    /**
     * 把请求回调写入当前客户端的拦截器链。
     */
    registerRequestInterceptor(this.instance, config);
  }

  /**
   * 允许调用方以指定的响应体类型注册响应回调。
   */
  public addResponseInterceptor<T = any>(config?: ResponseInterceptorConfig<T>): void {

    /**
     * 通过包内注册逻辑接入当前 Axios 响应链。
     */
    registerResponseInterceptor(this.instance, config);
  }

  /**
   * 发送 DELETE 请求，支持携带请求体。
   */
  public delete<T = any, Q = any>(url: string, data?: Q, config?: RequestClientConfig): Promise<T> {

    /**
     * 委托 DELETE 模块组装请求体和方法配置。
     */
    return deleteRequest<T, Q>(this, url, data, config);
  }

  /**
   * 发送 GET 请求，可附带查询参数。
   */
  public get<T = any, Q = any>(url: string, params?: Q, config?: RequestClientConfig): Promise<T> {

    /**
     * 委托 GET 模块设置查询参数和方法配置。
     */
    return get<T, Q>(this, url, params, config);
  }

  /**
   * 发送支持自定义请求体的 POST 请求。
   */
  public post<T = any, Q = any>(url: string, data?: Q, config?: RequestClientConfig): Promise<T> {

    /**
     * 委托 POST 模块把数据放入请求体。
     */
    return post<T, Q>(this, url, data, config);
  }

  /**
   * 发送支持自定义请求体的 PUT 请求。
   */
  public put<T = any, Q = any>(url: string, data?: Q, config?: RequestClientConfig): Promise<T> {

    /**
     * 委托 PUT 模块传递请求体与调用方配置。
     */
    return put<T, Q>(this, url, data, config);
  }

  /**
   * 提供通用请求入口，并让调用方声明预期结果类型。
   */
  public request<T>(url: string, config: RequestClientConfig): Promise<T> {

    /**
     * 交由请求模块执行 Axios 调用、响应转换和重试。
     */
    return request<T>(this.instance, url, config);
  }

  /**
   * 提供同时支持表单和直传的上传入口。
   */
  public upload<T = any>(url: string, data: UploadData, config?: IUploadRequestConfig): Promise<T> {

    /**
     * 让上传模块按方法编码文件，并经由当前客户端发送。
     */
    return upload<T>(this, url, data, config);
  }
}
