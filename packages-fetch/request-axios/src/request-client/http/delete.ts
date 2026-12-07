/**
 * 从 `../../types` 导入带有包内扩展项的请求配置类型。
 * 从 `../request-client` 导入`../request-client` 提供的当前模块依赖。
 */
import type {
  RequestClientConfig
} from "../../types";
import type RequestClient from "../request-client";

/**
 * 为统一请求入口组装 DELETE 方法与请求参数。
 */
export default function deleteRequest<T, Q>(

    /**
     * 依赖客户端的统一请求方法来发送 HTTP 请求。
     */
    client: Pick<RequestClient, "request">,

    /**
     * 接收请求目标地址。
     */
    url: string,

    /**
     * 接收可选的请求体，并保留调用方指定的数据类型。
     */
    data?: Q,

    /**
     * 接收调用方为这次请求提供的覆盖配置。
     */
    config?: RequestClientConfig
): Promise<T> {

  /**
   * 将本方法组装的配置交给统一请求流程。
   */
  return client.request<T>(url, {

    /**
     * 保留请求地址、请求头或超时等调用方配置。
     */
    ...config,

    /**
     * 将调用方的数据设置为请求体。
     */
    data,

    /**
     * 将最终请求方法固定为 DELETE。
     */
    method: "DELETE"
  });
}
