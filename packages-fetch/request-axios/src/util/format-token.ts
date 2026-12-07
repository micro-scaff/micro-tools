/**
 * 将访问令牌转换为可写入 Authorization 的值。
 */
export default function formatToken(token?: null | string): null | string {

  /**
   * 为有效令牌添加 Bearer 前缀，空令牌统一返回 null。
   */
  return token ? `Bearer ${token}` : null;
}
