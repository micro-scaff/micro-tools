/**
 * 定义默认业务响应中用于读取状态、数据和文案的字段。
 */
enum EField {

  /**
   * 标识判断业务请求是否成功的字段。
   */
  CODE = "code",

  /**
   * 标识存放业务数据的字段。
   */
  DATA = "data",

  /**
   * 标识存放业务提示文案的字段。
   */
  MESSAGE = "message"
}

/**
 * 让枚举汇总入口公开这些业务字段。
 */
export default EField;
