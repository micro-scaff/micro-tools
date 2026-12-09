# 异步和事件控制

都从 `@mt-kit/utils` 根入口命名导入。

| 目标 | API | 当前实现的行为 |
| --- | --- | --- |
| 等待输入稳定 | `debounce(fn, wait?, immediate?)` | 默认等待 250 ms，尾部执行使用最后一组参数。同批等待的 Promise 共享这次执行的结果。开启 `immediate` 后每轮首个调用立即执行，窗口内仍有调用时会安排尾部执行。 |
| 限制调用频率 | `throttle(fn, wait?, options?)` | 默认 300 ms，省略选项时为 `{ leading: true, trailing: false }`。启用 `trailing` 时使用最后一组参数。关闭尾部执行时，被跳过的调用若已有最近一次执行结果会复用该结果。传入选项时显式填写首尾策略。 |
| 每帧最多安排一次更新 | `animationFrameThrottle(fn)` | 用首个调用的参数预约浏览器动画帧，帧执行前忽略后续调用。回调异步运行，包装函数的返回值不能作为回调结果。 |
| 同类任务按顺序执行 | `queue(() => promise, { key })` | 同一个 `key` 的串行任务按提交顺序执行。省略 `key` 会共享默认队列。 |
| 只保留最新任务 | `queue(() => promise, { key, duration })` | 数字为防抖毫秒数，`true` 为 300 ms。同 key 的新防抖调用会取消旧任务对外的结果，旧 Promise 会拒绝。已经开始的任务仍会执行到结束，实际中断 I/O 要由任务自身实现。 |
| 共享相同的在途请求 | `createDedupedRequest(fn, cacheWindow?)` | 默认窗口 500 ms，依据原函数引用和逐项 `Object.is` 比较的参数复用进行中的 Promise。成功或失败都会清理记录，下一次调用会重新请求。 |

`debounce` 和 `throttle` 的包装函数返回 Promise。调用 `.cancel()` 会以 `AbortError` 拒绝仍在等待的调用，因此组件销毁时调用取消也要处理已发出的 Promise。若请求去重对新建对象参数失效，查看调用方是否复用原函数和对象引用，或是否能按业务签名传入稳定的原始值。

验证时针对需求观察真正执行的次数、使用哪次调用的参数，以及被跳过或取消的 Promise 如何结算。请求去重可用固定的异步函数和可控 Promise 分别验证在途复用、不同参数和结算后的重试。
