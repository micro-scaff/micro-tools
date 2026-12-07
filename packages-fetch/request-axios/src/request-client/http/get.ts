/**
 * 从 `../../types` 导入带有包内扩展项的请求配置类型。
 * 从 `../request-client` 导入`../request-client` 提供的当前模块依赖。
 */
import type {
  RequestClientConfig
} from "../../types";
import type RequestClient from "../request-client";

/**
 * 为统一请求入口组装 GET 方法与请求参数。
 */
export default function get<T, Q>(

    /**
     * 依赖客户端的统一请求方法来发送 HTTP 请求。
     */
    client: Pick<RequestClient, "request">,

    /**
     * 接收请求目标地址。
     */
    url: string,

    /**
     * 接收可选的查询参数，并保留调用方指定的参数类型。
     */
    params?: Q,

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
     * 将查询参数交给请求参数序列化流程。
     */
    params,

    /**
     * 将最终请求方法固定为 GET。
     */
    method: "GET"
  });
}
