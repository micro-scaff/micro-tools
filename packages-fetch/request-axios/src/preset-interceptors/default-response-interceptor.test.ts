/**
 * 从 `axios` 导入Axios 请求头容器。
 * 从 `vitest` 导入组织同一功能的测试用例、对请求结果和副作用进行断言、定义单个或参数化的测试用例。
 */
import {
  AxiosHeaders
} from "axios";
import {
  describe,
  expect,
  it
} from "vitest";

/**
 * 从 `../types` 导入携带扩展请求配置的 Axios 响应类型。
 * 从 `./default-response-interceptor` 导入创建转换业务响应的默认拦截器。
 */
import type {
  RequestResponse
} from "../types";
import defaultResponseInterceptor from "./default-response-interceptor";

/**
 * 准备本用例要使用或观测的 `createResponse`。
 */
const createResponse = (data: unknown, status = 200): RequestResponse<unknown> => {

  /**
   * 向当前替身调用返回用于断言的数据。
   */
  return {

    /**
     * 提供模拟响应或请求方法使用的配置。
     */
    config: {

      /**
       * 设置或检查本用例相关的 HTTP 请求头或响应头。
       */
      headers: new AxiosHeaders(),

      /**
       * 指定调用方期待得到的响应形式。
       */
      responseReturn: "data"
    },

    /**
     * 使用预设数据作为请求体或模拟响应体。
     */
    data,

    /**
     * 设置或检查本用例相关的 HTTP 请求头或响应头。
     */
    headers: {},

    /**
     * 指定或检查模拟响应的 HTTP 状态码。
     */
    status,

    /**
     * 设置对应状态码的状态文本。
     */
    statusText: "OK"
  };
};

/**
 * 组织 defaultResponseInterceptor 的用例并共享必要的测试准备。
 */
describe("defaultResponseInterceptor", () => {

  /**
   * 验证「204 空响应不会抛出 TypeError」场景。
   */
  it("204 空响应不会抛出 TypeError", () => {

    /**
     * 解构测试需要单独调用或控制的成员。
     */
    const {

      /**
       * 提供或提取响应成功时执行的回调。
       */
      fulfilled

    /**
     * 从默认响应预设读取成功回调。
     */
    } = defaultResponseInterceptor();

    /**
     * 确认空响应按约定返回 undefined。
     */
    expect(fulfilled?.(createResponse(undefined, 204))).toBeUndefined();
  });

  /**
   * 验证「显式 dataField undefined 时返回完整 body」场景。
   */
  it("显式 dataField undefined 时返回完整 body", () => {

    /**
     * 解构测试需要单独调用或控制的成员。
     */
    const {

      /**
       * 提供或提取响应成功时执行的回调。
       */
      fulfilled

    /**
     * 按本用例指定的选项创建默认响应预设。
     */
    } = defaultResponseInterceptor({

      /**
       * 设置可观察的业务数据提取规则。
       */
      dataField: undefined
    });

    /**
     * 准备或读取预期保持完整的响应体。
     */
    const body = {

      /**
       * 设置该模拟业务响应的状态码。
       */
      code: 200,

      /**
       * 用普通字段检查完整响应体没有被拆解。
       */
      value: "body"
    };

    /**
     * 断言值或对象引用保持一致。
     */
    expect(fulfilled?.(createResponse(body))).toBe(body);
  });
});
