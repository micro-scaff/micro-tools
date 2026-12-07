/**
 * 定义内置拦截器处理的默认状态值。
 */
enum EStatus {

  /**
   * 标识需要鉴权或刷新令牌的未授权状态。
   */
  StatusUnauthorized = 401,

  /**
   * 标识默认响应转换认可的业务成功状态。
   */
  StatusOk = 200,
}

/**
 * 让枚举汇总入口公开这些状态值。
 */
export default EStatus;
