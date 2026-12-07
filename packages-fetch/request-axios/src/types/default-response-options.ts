/**
 * 声明业务响应状态校验和数据提取规则。
 */
interface IDefaultResponseInterceptorOptions {

  /**
   * 响应数据中代表访问结果的字段名，也就是接口返回的状态码字段
   * 例如：code、status
   * 默认为 code
   */
  codeField?: string;

  /**
   * 指定业务数据的字段名，或提供函数来提取数据。
   * 省略时读取 data 字段，显式传入 undefined 时返回完整响应体。
   */
  dataField?: ((response: Record<string, unknown>) => unknown) | string;

  /**
   * 当 codeField 所指定的字段值与 code 相同时，代表接口访问成功。如果提供一个函数，则返回true代表接口访问成功
   * 默认业务成功状态为 200。
   */
  code?: ((code: number | string) => boolean) | number | string;
}

/**
 * 汇总业务响应转换的配置类型。
 */
export type { IDefaultResponseInterceptorOptions as DefaultResponseInterceptorOptions };
