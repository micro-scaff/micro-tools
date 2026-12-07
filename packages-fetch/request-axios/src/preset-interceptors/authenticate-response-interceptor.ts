/**
 * 引入 Axios 及其错误类型。
 */
import axios, {
  AxiosError
} from "axios";

/**
 * 从 `../enum` 导入默认业务响应字段枚举、鉴权和成功判断使用的状态枚举。
 * 从 `../request-client/http` 导入通知请求边界重新发起请求的内部信号。
 * 从 `../request-client` 导入负责请求配置、拦截器注册和文件传输的客户端。
 * 从 `../types` 导入带有包内扩展项的请求配置类型、响应拦截器的回调配置类型、鉴权错误判断的配置类型。
 * 从 `./refresh-token` 导入复用客户端当前的令牌刷新任务。
 * 从 `./wait-for-refresh-token` 导入等待共享刷新并响应单个请求的取消。
 */
import {
  Field,
  Status
} from "../enum";
import {
  RetryRequest
} from "../request-client/http";
import type {
  RequestClient
} from "../request-client";
import type {
  RequestClientConfig,
  ResponseInterceptorConfig,
  AuthenticateResponseInterceptorOptions
} from "../types";
import refreshToken from "./refresh-token";
import waitForRefreshToken from "./wait-for-refresh-token";

/**
 * 在请求配置中附带鉴权重试状态。
 */
type TRetryConfig = RequestClientConfig & {

  /**
   * 标记已用新令牌重试过的请求，限制再次刷新。
   */
  "__isRetryRequest"?: boolean;
};

/**
 * 同时描述 Axios HTTP 错误和业务响应转换抛出的字段。
 */
type TUnauthorizedError = AxiosError & {

  /**
   * 在 Axios 内部配置上保留已重试标记。
   */
  config?: AxiosError["config"] & TRetryConfig;

  /**
   * 允许从被拒绝的响应体中读取数值或字符串业务状态。
   */
  data?: Record<string, number | string>;
};

/**
 * 表示预设拦截器接收的鉴权失败回调。
 */
type TAuthenticateHandler = (error: TUnauthorizedError | null) => Promise<unknown>;

/**
 * 为直接注册的鉴权回调保留从请求边界执行重试的实现。
 */
const registeredHandlers = new WeakMap<TAuthenticateHandler, TAuthenticateHandler>();

/**
 * 取得包内注册时使用的回调。
 */
function getRegisteredAuthenticateHandler(handler: TAuthenticateHandler): TAuthenticateHandler {

  /**
   * 自定义失败回调继续使用调用方提供的函数。
   */
  return registeredHandlers.get(handler) ?? handler;
}

/**
 * 处理 401 未授权错误，并尝试刷新 token
 */
export default function authenticateResponseInterceptor({

  /**
   * 取得持有令牌刷新状态并发起重试的客户端。
   */
  client,

  /**
   * 取得无法通过刷新恢复时执行的重新认证回调。
   */
  doReAuthenticate,

  /**
   * 取得真正发起令牌刷新的回调。
   */
  doRefreshToken,

  /**
   * 读取调用方是否启用自动刷新。
   */
  enableRefreshToken,

  /**
   * 取得用于生成 Authorization 值的可选格式化函数。
   */
  formatToken,

  /**
   * 读取业务状态字段名和未授权判断规则。
   */
  options
}: {

  /**
   * 请求客户端
   */
  client: RequestClient;

  /**
   * 重新认证逻辑
   *
   * 退出登陆处理
   */
  doReAuthenticate?: () => Promise<void>;

  /**
   * 刷新 token 逻辑
   */
  doRefreshToken: () => Promise<string>;

  /**
   * 是否启用 refreshToken 功能
   *
   * 默认是关闭的
   */
  enableRefreshToken?: boolean;

  /**
   * 格式化 token 的函数
   */
  formatToken?: (token: string) => null | string;

  /**
   * 请求客户端选项
   */
  options?: AuthenticateResponseInterceptorOptions;

/**
 * 返回符合包内注册契约的响应拦截器配置。
 */
}): ResponseInterceptorConfig {

  /**
   * 在请求失败时判断是否应刷新令牌和重试。
   */
  async function rejectUnauthorized(error: TUnauthorizedError | null, deferRetry: boolean): Promise<unknown> {

    /**
     * 先排除已取消的请求，避免为它们触发鉴权恢复。
     */
    if (axios.isCancel(error)) {

      /**
       * 继续传播当前错误，保留错误对象及其上下文。
       */
      throw error;
    }

    /**
     * 从当前配置中提取本步骤使用的选项。
     */
    const {

      /**
       * 使用默认 code 字段读取业务状态，允许调用方覆盖。
       */
      codeField = Field.CODE,

      /**
       * 默认以 401 判断鉴权是否失效。
       */
      code = Status.StatusUnauthorized

    /**
     * 没有提供鉴权规则时使用内置字段和状态。
     */
    } = options ?? {};

    /**
     * 从错误中取得用于恢复原请求的配置。
     */
    const config = error?.config;

    /**
     * 选择用于鉴权判断的状态来源。
     */
    const status = error?.data

      /**
       * 有业务响应体时读取配置的业务状态字段。
       */
      ? error.data[codeField]

      /**
       * 其余情况使用 Axios 错误或原始响应的 HTTP 状态。
       */
      : error?.status ?? error?.response?.status;

    /**
     * 支持调用方用谓词或固定值识别鉴权失败。
     */
    const isUnauthorized = typeof code === "function"

      /**
       * 把候选状态交给调用方的判定函数。
       */
      ? code(status as number | string)

      /**
       * 使用固定状态时做严格相等判断。
       */
      : status === code;

    /**
     * 仅恢复属于鉴权失败且具备请求配置的错误。
     */
    if (!isUnauthorized || !config) {

      /**
       * 继续传播当前错误，保留错误对象及其上下文。
       */
      throw error;
    }

    /**
     * 自动刷新关闭或重试仍失败时转入重新认证。
     */
    if (!enableRefreshToken || config.__isRetryRequest) {

      /**
       * 等待调用方完成退出登录等重新认证处理。
       */
      await doReAuthenticate?.();

      /**
       * 记录需要重新登录的失败情况。
       */
      console.error("Re-authenticate failed, please login again.");

      /**
       * 继续传播当前错误，保留错误对象及其上下文。
       */
      throw error;
    }

    /**
     * 等待可共享的刷新任务，同时监听当前请求的取消。
     */
    const newToken = await waitForRefreshToken(config, () => {

      /**
       * 复用已有刷新，或为本批请求启动一次刷新。
       */
      return refreshToken(client, doRefreshToken, doReAuthenticate);
    });

    /**
     * 把下一次发送标记为鉴权重试，避免无限刷新。
     */
    config.__isRetryRequest = true;

    /**
     * 按调用方规则格式化令牌并替换授权请求头。
     */
    config.headers.Authorization = formatToken ? formatToken(newToken) : newToken;

    /**
     * 构造可在旧拦截器链结束后调用的重试操作。
     */
    const retry = (): Promise<unknown> => {

      /**
       * 用相同地址和已更新授权的配置重新发送请求。
       */
      return client.request(config.url as string, {

        /**
         * 保留原请求的方法、数据和取消信号。
         */
        ...config
      });
    };

    /**
     * 由注册入口决定是否将重试交给当前请求边界。
     */
    if (deferRetry) {

      /**
       * 把重试操作交给请求边界，避免旧响应链再次转换结果。
       */
      throw new RetryRequest(retry);
    }

    /**
     * 直接使用预设回调时，立即执行并返回重试结果。
     */
    return retry();
  }

  /**
   * 保留直接调用鉴权回调时返回重试结果的行为。
   */
  const rejected: TAuthenticateHandler = error => {

    /**
     * 没有包内响应拦截器链时，直接执行重试。
     */
    return rejectUnauthorized(error, false);
  };

  /**
   * 注册到包内时，将重试移到旧响应链之外。
   */
  registeredHandlers.set(rejected, error => {

    /**
     * 由包内请求边界接收重试操作。
     */
    return rejectUnauthorized(error, true);
  });

  /**
   * 返回可直接使用或注册到客户端的鉴权回调。
   */
  return {
    rejected
  };
}

/**
 * 提供客户端注册时使用的鉴权回调选择函数。
 */
export { getRegisteredAuthenticateHandler };
