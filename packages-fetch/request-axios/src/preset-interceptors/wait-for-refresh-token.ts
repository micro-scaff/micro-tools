/**
 * 引入 Axios 使用的取消错误类型。
 */
import {
  CanceledError
} from "axios";

/**
 * 引入带有包内扩展项的请求配置类型。
 */
import type {
  RequestClientConfig
} from "../types";

/**
 * 在共享刷新与单个请求的取消之间协调等待。
 */
export default async function waitForRefreshToken(
    {

      /**
       * 同时接收 Axios CancelToken 和 AbortSignal 作为取消来源。
       */
      cancelToken, signal
    }: RequestClientConfig,

    /**
     * 仅在确认请求仍有效后取得共享刷新任务。
     */
    refresh: () => Promise<string>
): Promise<string> {

  /**
   * 复用 Axios 原生错误，提前结束已取消的请求。
   */
  cancelToken?.throwIfRequested();

  /**
   * 检查进入等待前已触发的中止信号。
   */
  if (signal?.aborted) {

    /**
     * 为已经中止的请求抛出 Axios 可识别的取消错误。
     */
    throw new CanceledError("canceled");
  }

  /**
   * 启动或复用令牌刷新，等待者共享同一任务。
   */
  const refreshPromise = refresh();

  /**
   * 没有取消来源时无需包装刷新任务。
   */
  if (!signal && !cancelToken) {

    /**
     * 直接交付共享刷新的结果。
     */
    return refreshPromise;
  }

  /**
   * 保存本次等待所安装监听器的清理函数。
   */
  let cleanup: (() => void) | undefined;

  /**
   * 建立仅对当前请求生效的等待任务。
   */
  return new Promise<string>((resolve, reject) => {

    /**
     * 构造当前请求的 AbortSignal 回调。
     */
    const onAbort = (): void => {

      /**
       * 立刻拒绝当前等待并使用 Axios 取消类型。
       */
      reject(new CanceledError("canceled"));
    };

    /**
     * 定义在等待结束后移除监听器的操作。
     */
    cleanup = () => {

      /**
       * 移除当前请求的 AbortSignal 监听。
       */
      signal?.removeEventListener?.("abort", onAbort);

      /**
       * 从 Axios CancelToken 移除当前等待的订阅。
       */
      cancelToken?.unsubscribe(reject);
    };

    /**
     * 注册 AbortSignal 监听以响应浏览器中止。
     */
    signal?.addEventListener?.("abort", onAbort);

    /**
     * 订阅旧版取消令牌，并保留 Axios 提供的取消原因。
     */
    cancelToken?.subscribe(reject);

    /**
     * 将共享刷新结果传给当前任务，其他等待者各自独立。
     */
    void refreshPromise.then(resolve, reject);

  /**
   * 在刷新成功、失败或主动取消后进入统一清理。
   */
  }).finally(() => {

    /**
     * 释放当前请求注册的取消监听器。
     */
    cleanup?.();
  });
}
