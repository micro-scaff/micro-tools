/**
 * 从 `../../types` 导入带有包内扩展项的请求配置类型、由文件和附加字段组成的上传数据类型。
 * 从 `../request-client` 导入`../request-client` 提供的当前模块依赖。
 * 从 `./create-upload-form-data` 导入将文件和附加字段编码成表单。
 */
import type {
  RequestClientConfig,
  UploadData
} from "../../types";
import type RequestClient from "../request-client";
import createUploadFormData from "./create-upload-form-data";

/**
 * 在通用请求配置上增加上传方式选项。
 */
interface IUploadRequestConfig extends RequestClientConfig {

  /**
   * 上传方法
   * put上传
   *
   * 文件内容通过 Socket 链接直接传输，无额外编码/解码开销，适合大文件上传
   * 华为云实测：上传 5GB 以下文件时，PUT 比 POST 效率高约 20%
   *
   *
   * post 上传
   *
   * 需将文件拆分为多部分并添加边界标识，服务器需解析表单数据，消耗更多CPU和内存
   */
  method?: "put" | "post";
}

/**
 * 根据上传方式选择文件直传或表单上传。
 */
export default async function upload<T>(

    /**
     * 接收支持 POST 表单上传和 PUT 文件直传的客户端。
     */
    client: Pick<RequestClient, "post" | "put">,

    /**
     * 接收请求目标地址。
     */
    url: string,

    /**
     * 接收必需的文件及可选表单字段。
     */
    data: UploadData,

    /**
     * 接收方法和自定义请求头等上传配置。
     */
    config?: IUploadRequestConfig
): Promise<T> {

  /**
   * 验证文件是否存在
   */
  if (!data.file) {

    /**
     * 在没有文件时立即拒绝上传。
     */
    throw new Error("File is required for upload");
  }

  /**
   * 从当前配置中提取本步骤使用的选项。
   */
  const {

    /**
     * 未指定上传方法时使用 POST 表单。
     */
    method = "post",

    /**
     * 保留除了上传方式之外的请求配置。
     */
    ...rest

  /**
   * 允许省略自定义配置，并使用上面的默认项。
   */
  } = config || {};

  /**
   * 选择 PUT 时将文件作为原始请求体直传。
   */
  if (method === "put") {

    /**
     * PUT 直接把文件作为请求体。对象权限由存储服务的配置和调用方显式传入的 ACL 决定。
     * 签名 URL 所需的请求头可通过 config.headers 传入，由调用方与签名配置保持一致。
     */
    const finalConfig: RequestClientConfig = {

      /**
       * 透传签名地址可能需要的上传配置。
       */
      ...rest,

      /**
       * 为当前上传方式设置合适的内容类型和自定义请求头。
       */
      headers: {

        /**
         * 优先使用文件自带的 MIME 类型，缺省时按二进制流发送。
         */
        "Content-Type": data.file.type || "application/octet-stream",

        /**
         * 最后合并调用方请求头，让显式 Content-Type 覆盖默认值，并透传 ACL 等请求头。
         */
        ...rest?.headers
      }
    };

    /**
     * 直接把文件作为 PUT 请求体发送。
     */
    return client.put<T>(url, data.file, finalConfig);
  }

  /**
   * 为 POST 表单上传创建最终请求配置。
   */
  const finalConfig: RequestClientConfig = {

    /**
     * 保留请求地址、请求头或超时等调用方配置。
     */
    ...config,

    /**
     * 为当前上传方式设置合适的内容类型和自定义请求头。
     */
    headers: {

      /**
       * 将 POST 请求标为 multipart 表单。
       */
      "Content-Type": "multipart/form-data",

      /**
       * 允许调用方补充或覆盖默认的表单请求头。
       */
      ...config?.headers
    }
  };

  /**
   * 将上传数据编码成表单，并交由统一 POST 请求发送。
   */
  return client.post<T>(url, createUploadFormData(data), finalConfig);
}

/**
 * 汇总支持选择 HTTP 方法的上传配置类型。
 */
export type { IUploadRequestConfig };
