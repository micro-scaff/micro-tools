/**
 * 引入业务响应转换的配置类型。
 */
import type {
  DefaultResponseInterceptorOptions
} from "./default-response-options";

/**
 * 定义错误提示专用的预设配置。
 */
interface IErrorMessageResponseInterceptorOptions extends Omit<DefaultResponseInterceptorOptions, "dataField" | "code" | "codeField"> {

  /**
   * 按错误类别提供可选的提示文案覆盖值。
   */
  message?: {

    /**
     * 网络异常时的提示信息（错误信息包含 'Network Error' 时触发）
     */
    networkErrorMsg?: string;

    /**
     * 请求超时时的提示信息（错误信息包含 'timeout' 时触发）
     */
    timeoutMsg?: string;

    /**
     * 服务器500错误的提示信息（HTTP状态码500时触发）
     */
    serverErrorMsg?: string;

    /**
     * 资源不存在的提示信息（HTTP状态码404时触发）
     */
    notFoundMsg?: string;

    /**
     * 错误请求提示信息（HTTP状态码400时触发）
     */
    badRequestMsg?: string;

    /**
     * 未授权提示信息（HTTP状态码401时触发）
     */
    unauthorizedMsg?: string;

    /**
     * 禁止访问提示信息（HTTP状态码403时触发）
     */
    forbiddenMsg?: string;

    /**
     * 请求超时提示信息（HTTP状态码408时触发）
     */
    requestTimeoutMsg?: string;

    /**
     * 未匹配到具体错误时的默认提示信息
     */
    defaultMsg?: string;
  };
};

/**
 * 汇总本模块提供给其他目录的接口。
 */
export type {

  /**
   * 汇总错误提示配置保留的公开接口名称、错误提示文案的配置类型。
   */
  IErrorMessageResponseInterceptorOptions, IErrorMessageResponseInterceptorOptions as ErrorMessageResponseInterceptorOptions
};
