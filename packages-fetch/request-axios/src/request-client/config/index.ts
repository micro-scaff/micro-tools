/**
 * 汇总创建 Axios 实例并跟踪原始响应的实现。
 */
export {

  /**
   * 汇总合并请求默认值并初始化 Axios 实例、根据对象身份识别 Axios 原始响应。
   */
  default as createAxiosInstance, isRawResponse
} from "./create-axios-instance";

/**
 * 公开将数组编码预设转换为 Axios 序列化配置。
 */
export { default as getParamsSerializer } from "./get-params-serializer";
