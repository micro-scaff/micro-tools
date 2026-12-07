/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * 要求上传数据包含文件，同时允许附加字段。
 */
interface IUploadData {

  /**
   * 接收浏览器 File 或其他 Blob 作为待上传内容。
   */
  file: Blob | File;

  /**
   * 允许调用方提供与接口约定一致的附加表单字段。
   */
  [key: string]: any;
}

/**
 * 汇总由文件和附加字段组成的上传数据类型。
 */
export type { IUploadData as UploadData };
