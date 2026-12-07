/**
 * 从 `../enum` 导入默认业务响应字段枚举。
 * 从 `../types` 导入错误提示文案的配置类型、接收提示文案和原始错误的回调类型。
 */
import {
  Field
} from "../enum";
import type {
  ErrorMessageResponseInterceptorOptions,
  MakeErrorMessageFn
} from "../types";

/**
 * 按错误原因和自定义配置解析最终提示文案。
 */
export default function getErrorMessage(

    /**
     * 接收提示回调将一并收到的原始错误对象。
     */
    error: Parameters<MakeErrorMessageFn>[1],

    /**
     * 接收可覆盖内置文案的错误提示配置。
     */
    options: ErrorMessageResponseInterceptorOptions
): string {

  /**
   * 取得错误文本，以识别 Axios 网络和状态码错误。
   */
  const err: string = error?.toString?.() ?? "";

  /**
   * 从当前配置中提取本步骤使用的选项。
   */
  const {

    /**
     * 取出调用方可选的提示文案覆盖项。
     */
    message

  /**
   * 使用当前拦截器收到的文案配置。
   */
  } = options;

  /**
   * 当 Axios 报告网络错误时选择网络异常提示。
   */
  if (err?.includes("Network Error")) {

    /**
     * 优先使用配置的网络异常提示，空值时使用内置文案。
     */
    return message?.networkErrorMsg || "网络异常，请检查您的网络连接后重试。";
  }

  /**
   * 通过错误消息识别请求超时。
   */
  if (error?.message?.includes?.("timeout")) {

    /**
     * 优先使用配置的请求超时提示，空值时使用内置文案。
     */
    return message?.timeoutMsg || "请求超时，请稍后重试。";
  }

  /**
   * 识别 Axios 明确报告的 HTTP 500 错误。
   */
  if (err?.includes("Request failed with status code 500")) {

    /**
     * 优先使用配置的服务器内部错误提示，空值时使用内置文案。
     */
    return message?.serverErrorMsg || "服务器内部错误，请稍后重试。";
  }

  /**
   * 识别 Axios 明确报告的 HTTP 404 错误。
   */
  if (err?.includes("Request failed with status code 404")) {

    /**
     * 优先使用配置的资源不存在提示，空值时使用内置文案。
     */
    return message?.notFoundMsg || "请求资源不存在，请稍后重试。";
  }

  /**
   * 优先读取业务状态字段，再回退到错误的 HTTP 状态。
   */
  const status = error?.[Field.DATA]?.[Field.CODE] ?? error?.status;

  /**
   * 按业务状态或 HTTP 状态选择对应的提示。
   */
  switch (status) { /**
     * 处理请求参数或请求格式错误。
     */
    case 400: {

      /**
       * 优先使用配置的请求参数错误提示，空值时使用内置文案。
       */
      return message?.badRequestMsg || "请求错误，请检查您的输入并重试。";
    } /**
     * 处理登录失效或缺少授权。
     */
    case 401: {

      /**
       * 优先使用配置的登录失效提示，空值时使用内置文案。
       */
      return message?.unauthorizedMsg || "登录认证过期，请重新登录后继续。";
    } /**
     * 处理服务端拒绝访问。
     */
    case 403: {

      /**
       * 优先使用配置的访问被拒绝提示，空值时使用内置文案。
       */
      return message?.forbiddenMsg || "禁止访问，您没有权限访问此资源。";
    } /**
     * 处理找不到目标资源的情况。
     */
    case 404: {

      /**
       * 优先使用配置的资源不存在提示，空值时使用内置文案。
       */
      return message?.notFoundMsg || "未找到，请求的资源不存在。";
    } /**
     * 处理 HTTP 请求超时。
     */
    case 408: {

      /**
       * 优先使用配置的HTTP 408 超时提示，空值时使用内置文案。
       */
      return message?.requestTimeoutMsg || "请求超时，请稍后重试。";
    } /**
     * 为未覆盖的状态使用默认提示。
     */
    default: {

      /**
       * 优先使用配置的未识别的错误提示，空值时使用内置文案。
       */
      return message?.defaultMsg || "";
    }
  }
}
