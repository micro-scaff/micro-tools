/**
 * 从 `../enum` 导入鉴权和成功判断使用的状态枚举、默认业务响应字段枚举。
 * 从 `../types` 导入业务响应转换的配置类型、携带扩展请求配置的 Axios 响应类型。
 */
import {
  Status,
  Field
} from "../enum";
import {
  DefaultResponseInterceptorOptions,
  RequestResponse
} from "../types";

/**
 * 根据 responseReturn 和默认业务响应约定转换 AxiosResponse。
 * 该函数同时供默认响应拦截器和 RequestClient 的兜底逻辑使用，确保无论调用方是否
 * 显式注册拦截器，raw/body/data 三种返回模式都具有一致的运行时语义。
 */
export default function transformResponse<T>(

    /**
     * 接收 Axios 原始响应，包括响应体、状态和请求配置。
     */
    response: RequestResponse<T>,

    /**
     * 允许按接口协议配置业务状态判断和数据提取逻辑。
     */
    options: DefaultResponseInterceptorOptions = {}
): unknown {

  /**
   * 确定业务响应状态字段，默认读取 code。
   */
  const codeField = options.codeField ?? Field.CODE;

  /**
   * 显式传入 undefined 表示返回完整 body；未提供该字段时才使用默认的 data。
   */
  const dataField = Object.prototype.hasOwnProperty.call(options, "dataField")

    /**
     * 保留显式传入的字段名、转换函数或 undefined。
     */
    ? options.dataField

    /**
     * 省略配置时从默认的 data 字段提取业务数据。
     */
    : Field.DATA;

  /**
   * 确定成功状态值或调用方给出的判定函数。
   */
  const code = options.code ?? Status.StatusOk;

  /**
   * 从当前配置中提取本步骤使用的选项。
   */
  const {

    /**
     * 读取原请求配置以决定本次返回模式。
     */
    config,

    /**
     * 取出响应体以供业务校验和数据提取。
     */
    data: responseData,

    /**
     * 取出用于基础成功判断的 HTTP 状态码。
     */
    status

  /**
   * 从同一个 Axios 响应中取得这些字段。
   */
  } = response;

  /**
   * 在原始模式下直接交付 Axios 响应。
   */
  if (config.responseReturn === "raw") {

    /**
     * 保留请求配置、状态、响应头和响应体。
     */
    return response;
  }

  /**
   * 对成功和重定向范围内的响应应用 body 或 data 转换。
   */
  if (status >= 200 && status < 400) {

    /**
     * 选择完整响应体时跳过业务状态和数据提取。
     */
    if (config.responseReturn === "body") {

      /**
       * 交付未拆解的响应体。
       */
      return responseData;
    }

    /**
     * 204、空 body 和原始值响应都不存在可读取的业务 code/data 字段。
     * 此时直接返回 body，避免合法响应被转换为无关的 TypeError。
     */
    if (responseData === null || typeof responseData !== "object") {

      /**
       * 交付未拆解的响应体。
       */
      return responseData;
    }

    /**
     * 将对象响应体作为可按业务字段名读取的记录。
     */
    const responseRecord = responseData as Record<string, unknown>;

    /**
     * 判断业务状态是否由响应体明确提供。
     */
    const hasBusinessCode = Object.prototype.hasOwnProperty.call(responseRecord, codeField);

    /**
     * 兼容没有业务状态的普通响应，并处理自定义成功规则。
     */
    const isBusinessSuccess = !hasBusinessCode || (typeof code === "function"

      /**
       * 用调用方的函数判断业务状态是否成功。
       */
      ? code(responseRecord[codeField] as number | string)

      /**
       * 没有自定义函数时严格比较业务状态值。
       */
      : responseRecord[codeField] === code);

    /**
     * 只有业务状态成功时才继续提取返回数据。
     */
    if (isBusinessSuccess) {

      /**
       * 显式要求保留完整响应体时无需读取字段。
       */
      if(dataField === undefined) {

        /**
         * 交付未拆解的响应体。
         */
        return responseData;
      }

      /**
       * 允许调用方执行自定义的数据转换。
       */
      if (typeof dataField === "function") {

        /**
         * 交付自定义转换函数返回的结果。
         */
        return dataField(responseRecord);
      }

      /**
       * 非业务信封响应没有默认 data 字段时，保留完整 body，兼容普通 REST API。
       */
      return !hasBusinessCode && !Object.prototype.hasOwnProperty.call(responseRecord, dataField)

        /**
         * 没有可提取的数据字段时返回完整响应体。
         */
        ? responseData

        /**
         * 根据配置的字段名返回业务数据。
         */
        : responseRecord[dataField];
    }
  }

  /**
   * 以原始响应拒绝 HTTP 或业务状态未通过的结果。
   */
  throw response;
}
