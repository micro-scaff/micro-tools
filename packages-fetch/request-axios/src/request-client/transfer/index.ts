/**
 * 公开创建使用统一请求流程的下载方法。
 */
export { default as createDownload } from "./download";

/**
 * 引入 `./upload` 提供的当前模块依赖。
 */
export {

  /**
   * 汇总按上传方法选择文件直传或表单上传、支持选择 HTTP 方法的上传配置类型。
   */
  default as upload, type IUploadRequestConfig
} from "./upload";
