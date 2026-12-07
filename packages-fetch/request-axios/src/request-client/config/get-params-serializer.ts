/**
 * 从 `axios` 导入Axios 单次请求的配置类型。
 * 从 `qs` 导入负责查询参数和数组的序列化。
 */
import type {
  AxiosRequestConfig
} from "axios";
import qs from "qs";

/**
 * 引入创建请求客户端时使用的实例配置类型。
 */
import type {
  RequestClientOptions
} from "../../types";

/**
 * 把包内的数组编码预设转换成 Axios 接受的参数序列化配置。
 */
export default function getParamsSerializer(paramsSerializer: RequestClientOptions["paramsSerializer"]): AxiosRequestConfig["paramsSerializer"] {

  /**
   * 在传入预设名称时，构造 qs 序列化函数。
   */
  if (typeof paramsSerializer === "string") {

    /**
     * 向 Axios 提供接收实际查询参数的回调。
     */
    return params => {

      /**
       * 用 qs 生成 URL 查询字符串。
       */
      return qs.stringify(params, {

        /**
         * 按调用方选择的预设编码查询参数中的数组。
         */
        arrayFormat: paramsSerializer
      });
    };
  }

  /**
   * 直接透传自定义序列化函数、配置对象或未设置值。
   */
  return paramsSerializer;
}
