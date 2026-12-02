/**
 * 消息队列
 * 支持两种模式：
 * 1. 串行模式：按顺序执行，一个完成后再执行下一个
 * 2. 防抖模式：新调用取消同 key 的旧任务，静默达到指定时长后执行最新任务
 */

// 默认防抖时间（毫秒）
const DEFAULT_DEBOUNCE_TIME = 300;

interface IQueueItem<T = unknown> {
  id: symbol;
  task: () => Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
  timer?: ReturnType<typeof setTimeout>; // 用于防抖模式的定时器
}

// 存储各队列的待执行任务
const queues = new Map<string, IQueueItem<unknown>[]>();

// 同一 key 的防抖任务可能在上一个任务结束前启动，也可能与串行任务重叠。
// 集合保留每个仍在运行的任务 ID，供后续防抖调用逐个标记取消。
const runningTaskIds = new Map<string, Set<symbol>>();

// 记录已取消、但仍在串行队列中排队或仍在执行的任务。
// 排队任务出队时消费标记，执行中任务结算其对外的 Promise 后清除标记。
const cancelledIds = new Map<string, Set<symbol>>();

// 存储队列是否正在处理中
const processing = new Map<string, boolean>();

// 存储防抖模式下的待执行任务 (key -> item)
const pendingDebounceItem = new Map<string, IQueueItem<unknown>>();

/**
 * 检查任务是否被取消
 */
const isCancelled = (key: string, id: symbol): boolean => {
  return cancelledIds.get(key)?.has(id) ?? false;
};

/**
 * 新的防抖调用会取消同 key 下已排队、执行中和仍在计时的旧任务。
 * 已开始的任务仍会执行到结束，取消标记决定对外返回的 Promise 如何结算。
 */
const markPreviousAsCancelled = (key: string): void => {
  const cancelledSet = cancelledIds.get(key) ?? new Set<symbol>();

  cancelledIds.set(key, cancelledSet);

  // 1. 取消排队中的任务 (普通队列模式)
  const queueItems = queues.get(key) ?? [];

  for (const item of queueItems) {
    cancelledSet.add(item.id);
  }

  // 2. 取消正在执行的任务
  const runningIds = runningTaskIds.get(key) ?? [];

  for (const runningId of runningIds) {
    cancelledSet.add(runningId);
  }

  // 3. 取消防抖等待中的任务
  const pendingItem = pendingDebounceItem.get(key);

  if (pendingItem) {
    if (pendingItem.timer) {
      clearTimeout(pendingItem.timer);
    }

    // 计时已取消，旧任务不会进入执行阶段，因此在这里直接拒绝其 Promise。
    pendingItem.reject(new Error("任务已取消：新任务已到达"));
    pendingDebounceItem.delete(key);
  }
};

/**
 * 排队项、运行中任务或防抖计时器仍存在时，保留该 key 的共享状态。
 * 例如旧防抖任务结束时，新任务可能已开始运行，后续调用仍需能取消它。
 */
const checkAndCleanQueue = (key: string): void => {
  const queueList = queues.get(key);

  const isQueueEmpty = !queueList || queueList.length === 0;

  const isRunning = (runningTaskIds.get(key)?.size ?? 0) > 0;

  const isPendingDebounce = pendingDebounceItem.has(key);

  if (isQueueEmpty && !isRunning && !isPendingDebounce) {
    queues.delete(key);
    cancelledIds.delete(key);
    processing.delete(key);
    runningTaskIds.delete(key);
  }
};

/**
 * 处理普通队列
 */
const processQueue = async (key: string, runningIds: Set<symbol>): Promise<void> => {

  // 如果正在处理，直接返回
  if (processing.get(key)) {
    return;
  }

  const queueList = queues.get(key);

  if (!queueList || queueList.length === 0) {
    processing.set(key, false);
    checkAndCleanQueue(key);

    return;
  }

  // 开始处理队列
  processing.set(key, true);

  while (queueList.length > 0) {
    const item = queueList.shift();

    if (!item) {
      break;
    }

    // 已取消的排队任务在出队时就拒绝，其函数不会执行。
    if (isCancelled(key, item.id)) {
      cancelledIds.get(key)?.delete(item.id);
      item.reject(new Error("任务已取消：前置任务已被取消"));

      continue;
    }

    // 在调用任务函数前登记 ID，任务函数内部同步提交的新防抖调用也能找到当前任务。
    runningIds.add(item.id);

    try {
      // eslint-disable-next-line no-await-in-loop
      const result = await item.task();

      // 检查是否被取消 (执行后)
      if (isCancelled(key, item.id)) {
        item.reject(new Error("任务已取消"));
      } else {
        item.resolve(result);
      }
    } catch (error) {

      // 执行中收到取消信号时，调用方收到取消错误，否则收到任务自身的错误。
      item.reject(isCancelled(key, item.id) ? new Error("任务已取消") : error);
    } finally {

      // 等结果或错误已交给调用方后，再清除本任务的运行记录和取消标记。
      runningIds.delete(item.id);
      cancelledIds.get(key)?.delete(item.id);
    }
  }

  // 处理完成，清理状态
  processing.set(key, false);
  checkAndCleanQueue(key);
};

/**
 * 防抖计时结束后执行任务。计时期间被替换的任务由提交新任务时拒绝。
 */
const executeTask = async <T>(
  key: string,
  item: IQueueItem<T>,
  runningIds: Set<symbol>
): Promise<void> => {
  runningIds.add(item.id);

  try {
    const result = await item.task();

    if (isCancelled(key, item.id)) {
      item.reject(new Error("任务已取消"));
    } else {
      item.resolve(result);
    }
  } catch (error) {

    // 任务自身抛错时也检查取消标记，保证已取消的调用以取消错误结束。
    item.reject(isCancelled(key, item.id) ? new Error("任务已取消") : error);
  } finally {

    // 只清理当前任务的 ID。若更新的任务已开始，它的记录仍需保留给下一次取消。
    runningIds.delete(item.id);
    cancelledIds.get(key)?.delete(item.id);
    checkAndCleanQueue(key);
  }
};

interface IQueueOptions {
  key?: string;

  /**
   * 防抖时间 (毫秒)
   * 如果为 true，默认为 300ms
   * 如果为 false 或 undefined，则为普通串行队列
   * 如果有值，则开启防抖模式：在该时间内有新请求进入，会取消上一个请求，重新计时。
   */
  duration?: boolean | number;
}

/**
 * 队列请求方法
 * @param fn 数据请求函数
 * @param options 配置项 (包含 key, duration)
 */
export default function queue<T = unknown>(
    fn: () => Promise<T>,
    options?: IQueueOptions
): Promise<T> {
  const {
    key = "default-queue",
    duration
  } = options ?? {};

  // 参数验证
  if (!key || typeof key !== "string") {
    return Promise.reject(new Error("队列 key 必须是有效的字符串"));
  }

  if (typeof fn !== "function") {
    return Promise.reject(new Error("任务必须是一个返回 Promise 的函数"));
  }

  return new Promise<T>((resolve, reject) => {
    const id = Symbol(`${key}-${Date.now()}-${Math.random()}`);

    // 确定是否启用防抖模式及时间
    const isDebounceMode = typeof duration === "number" || duration === true;

    let debounceTime = 0;

    if (typeof duration === "number") {

      // 验证防抖时间必须是非负数
      if (duration < 0) {
        reject(new Error("防抖时间不能为负数"));

        return;
      }

      debounceTime = duration;
    } else if (duration === true) {
      debounceTime = DEFAULT_DEBOUNCE_TIME;
    }

    // 串行执行器和防抖定时器共享同一个集合，取消时可以看到两种模式下的运行中任务。
    const runningIds = runningTaskIds.get(key) ?? new Set<symbol>();

    runningTaskIds.set(key, runningIds);

    if (isDebounceMode) {

      // 先取消旧任务，再启动新任务的计时，当前任务因此不会被本次取消标记命中。
      markPreviousAsCancelled(key);

      const item: IQueueItem<T> = {
        id,
        task: fn,
        resolve,
        reject
      };

      item.timer = setTimeout(() => {

        // 只有仍被登记为等待中的任务才能从计时状态转入运行状态。
        if (pendingDebounceItem.get(key)?.id !== id) {
          return;
        }

        pendingDebounceItem.delete(key);
        executeTask(key, item, runningIds);
      }, debounceTime);

      // 注册下一次防抖调用可以替换的任务。共享 Map 用 unknown 容纳不同的结果类型。
      pendingDebounceItem.set(key, {
        ...item,
        resolve: (value: unknown) => {
          return resolve(value as T);
        },
        reject
      });
    } else {

      // 普通串行模式
      const queueList = queues.get(key) ?? [];

      if (!queues.has(key)) {
        queues.set(key, queueList);
      }

      queueList.push({
        id,
        task: fn,

        // 类型兼容修正: 使 resolve 和 reject 适配 unknown
        resolve: (value: unknown) => {
          return resolve(value as T);
        },
        reject
      });

      processQueue(key, runningIds);
    }
  });
}
