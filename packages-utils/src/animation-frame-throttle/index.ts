type TFunctionArgs<Args extends unknown[] = unknown[], Return = void> = (...args: Args) => Return;

/**
 * 创建一个使用 requestAnimationFrame 的函数节流（throttle）版本
 *
 * 函数节流的目的是限制一个函数在特定时间内的调用次数，以避免过于频繁的执行，以确保性能优化或更平滑的动画效果时
 *
 * @param fn
 * @returns
 *
 * 使用场景：
 *
 * 1、滚动事件处理
 * window.addEventListener('scroll', animationFrameThrottle(handleScroll));
 *
 * 2、窗口大小改变
 * window.addEventListener('resize', animationFrameThrottle(handleResize));
 *
 * 3、动画效果
 * const animatedFunction = animationFrameThrottle(updateAnimation);
 */
export default function animationFrameThrottle<T extends TFunctionArgs>(fn: T): T {
  let isLocked = false;

  return function(this: unknown, ...args: Parameters<T>): ReturnType<T> {
    if (isLocked) {
      return undefined as unknown as ReturnType<T>;
    }

    // 从预约动画帧到回调结束期间持有锁，同一时间只允许一个回调等待或执行。
    isLocked = true;

    window.requestAnimationFrame(() => {
      try {
        // eslint-disable-next-line unicorn/no-this-outside-of-class
        fn.apply(this, args);
      } finally {

        // 回调抛错时仍要释放锁，否则后续调用会一直被上面的判断拦截。
        // finally 只做清理，回调的异常会继续交给浏览器处理。
        isLocked = false;
      }
    });

    return undefined as unknown as ReturnType<T>;
  } as unknown as T;
}
