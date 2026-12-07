/**
 * 引入用于创建实例和识别取消的 Axios 接口。
 */
import axios from "axios";

/**
 * 从 `../request-client` 导入负责请求配置、拦截器注册和文件传输的客户端。
 * 从 `../types` 导入错误提示文案的配置类型、接收提示文案和原始错误的回调类型、响应拦截器的回调配置类型。
 * 从 `./get-error-message` 导入根据错误原因和用户配置选择提示文案。
 */
import type {
  RequestClient
} from "../request-client";
import type {
  ErrorMessageResponseInterceptorOptions,
  MakeErrorMessageFn,
  ResponseInterceptorConfig
} from "../types";
import getErrorMessage from "./get-error-message";

/**
 * 定义错误提示预设接受的回调和兼容选项。
 */
interface IExtendOptions {

  /**
   * 保留旧版允许传入客户端的公开选项。
   */
  client?: RequestClient;

  /**
   * 接收提示文案和原始错误的回调。
   */
  errorFn: MakeErrorMessageFn;

  /**
   * 允许为不同错误场景覆盖提示文案。
   */
  options?: ErrorMessageResponseInterceptorOptions;
}

/**
 * 创建负责通知调用方的响应失败回调。
 */
export default function errorMessageResponseInterceptor({

  /**
   * 取得调用方的错误提示处理函数。
   */
  errorFn,

  /**
   * 未传提示配置时使用内置文案。
   */
  options = {}
}: IExtendOptions): ResponseInterceptorConfig {

  /**
   * 仅注册负责错误提示的拒绝回调。
   */
  return {

    /**
     * 收到原始错误后决定是否调用提示回调。
     */
    rejected: (error): Promise<never> => {

      /**
       * 取消属于主动停止操作，直接传播取消错误。
       */
      if (axios.isCancel(error)) {

        /**
         * 让错误以原引用继续传递到后续拦截器或调用方。
         */
        return Promise.reject(error);
      }

      /**
       * 向调用方交付解析后的提示文案以及原错误引用。
       */
      errorFn?.(getErrorMessage(error, options), error);

      /**
       * 让错误以原引用继续传递到后续拦截器或调用方。
       */
      return Promise.reject(error);
    }
  };
}
