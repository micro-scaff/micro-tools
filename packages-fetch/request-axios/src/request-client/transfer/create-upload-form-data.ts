/**
 * 引入由文件和附加字段组成的上传数据类型。
 */
import type {
  UploadData
} from "../../types";

/**
 * 将上传文件和其他参数编码为 multipart 表单。
 */
export default function createUploadFormData(data: UploadData): FormData {

  /**
   * 创建用于 POST 上传的表单容器。
   */
  const formData = new FormData();

  /**
   * 逐个读取上传对象的字段名和字段值。
   */
  for (const [

    /**
     * 保留字段名作为表单键或数组字段的前缀。
     */
    key,

    /**
     * 取得字段值，判断是否需要展开数组。
     */
    value
  ] of Object.entries(data)) {

    /**
     * 对于数组，按索引展开成多个字段。
     */
    if (Array.isArray(value)) {

      /**
       * 逐个读取上传对象的字段名和字段值。
       */
      for (const [

        /**
         * 取得元素在原数组中的索引。
         */
        index,

        /**
         * 取得需要独立写入表单的元素值。
         */
        item
      ] of value.entries()) {

        /**
         * 使用带索引的表单键保留数组元素位置。
         */
        formData.append(`${key}[${index}]`, item);
      }

    /**
     * 标量值和文件直接按原字段名写入。
     */
    } else {

      /**
       * 向表单追加单个字段。
       */
      formData.append(key, value);
    }
  }

  /**
   * 返回包含文件和附加字段的表单。
   */
  return formData;
}
