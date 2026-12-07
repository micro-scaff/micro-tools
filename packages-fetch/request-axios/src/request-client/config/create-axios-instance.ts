/**
 * 从 `axios` 导入 Axios 和实例类型。
 * 从 `defu` 导入按调用方配置优先级合并默认值。
 */
import axios, {
  AxiosInstance
} from "axios";
import {
  defu as merge
} from "defu";

/**
 * 从 `../../types` 导入客户端配置和响应类型。
 * 从 `./get-params-serializer` 导入将数组编码预设转换为 Axios 序列化配置。
 */
import type {
  RequestClientOptions,
  RequestResponse
} from "../../types";
import getParamsSerializer from "./get-params-serializer";

/**
 * 记录 Axios 原始响应的对象身份，允许响应对象随请求释放。
 */
const rawResponses = new WeakSet<object>();

/**
 * 记录原始配置和响应头的对应关系，用于识别自定义拦截器返回的响应浅拷贝。
 */
const headersByConfig = new WeakMap<RequestResponse["config"], RequestResponse["headers"]>();

/**
 * 识别 Axios 原始响应及保留传输元数据的响应浅拷贝。
 */
function isRawResponse(response: unknown): response is RequestResponse {

  /**
   * 原始响应和响应浅拷贝都必须是对象。
   */
  if (typeof response !== "object" || response === null) {

    /**
     * 直接交付原始值和空值。
     */
    return false;
  }

  /**
   * 原始对象已由 Axios 实例登记。
   */
  if (rawResponses.has(response)) {

    /**
     * 继续按请求配置处理原始响应。
     */
    return true;
  }

  /**
   * 仅检查可能为响应浅拷贝的对象。
   */
  if (!("data" in response) || !("status" in response)) {

    /**
     * 保留已经提取的业务结果。
     */
    return false;
  }

  /**
   * 读取浅拷贝可保留的原始传输元数据。
   */
  const {
    config, headers
  } = response as Partial<RequestResponse>;

  /**
   * 使用同一原始配置和响应头的对象身份识别浅拷贝。
   */
  return config !== undefined && headers !== undefined && headersByConfig.get(config) === headers;
}

/**
 * 为单个客户端创建 Axios 实例并设置响应跟踪。
 */
export default function createAxiosInstance(options: RequestClientOptions): AxiosInstance {

  /**
   * 定义调用方无需显式传入的默认配置。
   */
  const defaults: RequestClientOptions = {

    /**
     * 集中声明适用于常规请求的默认请求头。
     */
    headers: {

      /**
       * 默认按 UTF-8 JSON 描述请求体内容。
       */
      "Content-Type": "application/json;charset=utf-8"
    },

    /**
     * 默认返回业务响应中的数据。
     */
    responseReturn: "data",

    /**
     * 将默认超时设置为 10 秒。
     */
    timeout: 10_000
  };

  /**
   * 在调用方配置未提供值时补齐默认值。
   */
  const config = merge(options, defaults);

  /**
   * 用合并后的配置创建独立的 Axios 实例。
   */
  const instance = axios.create({

    /**
     * 保留请求地址、请求头或超时等调用方配置。
     */
    ...config,

    /**
     * 将字符串预设转换为 Axios 可以直接使用的序列化配置。
     */
    paramsSerializer: getParamsSerializer(config.paramsSerializer)
  });

  /**
   * 先记录 Axios 交付的对象，再交给调用方的响应拦截器。
   */
  instance.interceptors.response.use(response => {

    /**
     * 记录 Axios 实际返回的对象，供后续转换逻辑按身份判断。
     */
    rawResponses.add(response);

    /**
     * 保留传输元数据的对象身份，供后续识别响应浅拷贝。
     */
    headersByConfig.set(response.config, response.headers);

    /**
     * 将原始响应传给后续响应拦截器。
     */
    return response;
  });

  /**
   * 交付已设置默认配置和响应跟踪的实例。
   */
  return instance;
}

/**
 * 供请求和响应拦截器识别 Axios 原始响应。
 */
export { isRawResponse };
