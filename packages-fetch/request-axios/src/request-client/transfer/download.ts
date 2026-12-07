/**
 * 从 `../../types` 导入带有包内扩展项的请求配置类型、携带扩展请求配置的 Axios 响应类型。
 * 从 `../request-client` 导入`../request-client` 提供的当前模块依赖。
 */
import {
  RequestClientConfig,
  RequestResponse
} from "../../types";
import type RequestClient from "../request-client";

/**
 * 复用通用请求配置，并限定文件下载支持的方法和返回模式。
 */
type TDownloadRequestConfig = {

  /**
   * 允许用 GET 或 POST 下载文件。
   */
  method?: "get" | "post";

  /**
   * 定义期望获得的数据类型。
   * raw: 原始的AxiosResponse，包括headers、status等。
   * body: 只返回响应数据的BODY部分(Blob)
   */
  responseReturn?: "body" | "raw";
} & Omit<RequestClientConfig, "responseReturn">;

/**
 * 定义返回文件内容的下载配置。
 */
type TDownloadBodyRequestConfig = TDownloadRequestConfig & {

  /**
   * 省略返回模式或显式指定 body 时返回文件内容。
   */
  responseReturn?: "body";
};

/**
 * 定义需要保留响应元数据的下载配置。
 */
type TDownloadRawRequestConfig = TDownloadRequestConfig & {

  /**
   * 指定 raw 时保留状态、响应头和文件内容。
   */
  responseReturn: "raw";
};

/**
 * 定义公开下载方法的两个结果重载。
 */
interface IDownload {

  /**
   * 显式请求 raw 时返回携带完整元数据的 Axios 响应。
   */
  <T = Blob>(url: string, config: TDownloadRawRequestConfig): Promise<RequestResponse<T>>;

  /**
   * 默认只返回文件内容，类型缺省为 Blob。
   */
  <T = Blob>(url: string, config?: TDownloadBodyRequestConfig): Promise<T>;
}

/**
 * 创建可独立调用并使用当前客户端发请求的下载方法。
 */
export default function createDownload(client: Pick<RequestClient, "request">): IDownload {

  /**
   * 下载文件
   * @param url 文件的完整链接
   * @param config 配置信息，可选
   *
   * onDownloadProgress 下载进度回调
   *
   * @returns 如果config.responseReturn为'body'，则返回Blob(默认)，否则返回RequestResponse<Blob>， 配和 import { downloadDataFile } from "@mt-kit/utils"; 进行文件下载
   */
  function download<T = Blob>(

      /**
       * 接收请求目标地址。
       */
      url: string,

      /**
       * 接收下载方法、返回模式和其他请求选项。
       */
      config?: TDownloadRequestConfig
  ): Promise<T | RequestResponse<T>> {

    /**
     * 从当前配置中提取本步骤使用的选项。
     */
    const {

      /**
       * 未指定方法时使用 GET 下载。
       */
      method = "get",

      /**
       * 未指定返回模式时直接交付文件内容。
       */
      responseReturn = "body",

      /**
       * 把其余请求选项留给统一请求方法。
       */
      ...rest

    /**
     * 允许省略自定义配置，并使用上面的默认项。
     */
    } = config || {};

    /**
     * 构造包含文件响应类型的请求配置。
     */
    const finalConfig: TDownloadRequestConfig = {

      /**
       * 使用上面解析出的下载返回模式。
       */
      responseReturn,

      /**
       * 继续传递自定义请求头、查询参数等选项。
       */
      ...rest,

      /**
       * 要求 Axios 按 Blob 处理下载响应体。
       */
      responseType: "blob"
    };

    /**
     * 将下载请求交给统一流程，保留两个重载约定的返回方式。
     */
    return client.request<T | RequestResponse<T>>(url, {

      /**
       * 应用文件响应配置，避免在下载路径重复拆包。
       */
      ...finalConfig,

      /**
       * 使用调用方指定或默认的下载 HTTP 方法。
       */
      method
    });
  }

  /**
   * 交付已绑定请求客户端且保留重载的下载函数。
   */
  return download;
}
