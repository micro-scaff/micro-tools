/**
 * 引入负责请求配置、拦截器注册和文件传输的客户端。
 */
import type {
  RequestClient
} from "../request-client";

/**
 * 为同一个客户端协调共享令牌刷新。
 */
export default function refreshToken(

    /**
     * 从当前客户端读取和更新共享刷新状态。
     */
    client: RequestClient,

    /**
     * 由调用方完成刷新请求并返回新令牌。
     */
    doRefreshToken: () => Promise<string>,

    /**
     * 刷新失败时可执行调用方的重新认证逻辑。
     */
    doReAuthenticate?: () => Promise<void>
): Promise<string> {

  /**
   * 当前没有刷新任务时才发起新任务。
   */
  if (!client.refreshTokenPromise) {

    /**
     * 从启动刷新起向调用方暴露刷新中的状态。
     */
    client.isRefreshing = true;

    /**
     * 通过微任务调用可同时捕获“返回 rejected Promise”和“同步 throw”两类刷新失败。
     */
    // eslint-disable-next-line unicorn/prefer-promise-try -- Promise.try 尚未获得目标浏览器的稳定支持
    client.refreshTokenPromise = Promise.resolve().then(() => {

      /**
       * 运行调用方提供的刷新函数。
       */
      return doRefreshToken();

    /**
     * 对刷新任务成功返回的值进行校验。
     */
    }).then(newToken => {

      /**
       * 将空字符串等无效刷新结果当作刷新失败。
       */
      if (!newToken) {

        /**
         * 向所有等待者提供明确的刷新失败原因。
         */
        throw new Error("刷新 Token 返回了空值");
      }

      /**
       * 把校验通过的令牌交给所有等待重试的请求。
       */
      return newToken;

    /**
     * 在共享刷新链中集中处理失败。
     */
    }).catch(async refreshError => {

      /**
       * 记录刷新失败后需要重新登录的情况。
       */
      console.error("Refresh token failed, please login again.");

      /**
       * 为同一次刷新失败调用一次重新认证。
       */
      await doReAuthenticate?.();

      /**
       * 拒绝共享任务并保留刷新错误。
       */
      throw refreshError;

    /**
     * 刷新结束时统一恢复共享状态。
     */
    }).finally(() => {

      /**
       * 关闭对外的刷新中标记。
       */
      client.isRefreshing = false;

      /**
       * 释放已结束的刷新任务，允许后续请求启动新一轮刷新。
       */
      client.refreshTokenPromise = null;

      /**
       * 保留旧公开字段的兼容性，同时确保历史队列引用不会继续累积。
       */
      client.refreshTokenQueue = [];
    });
  }

  /**
   * 将正在运行的同一个任务交给所有等待请求。
   */
  return client.refreshTokenPromise;
}
