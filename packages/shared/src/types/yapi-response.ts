/**
 * YApi 统一响应格式
 * 100% 对齐 YApi 官方响应格式
 *
 * 说明：
 * - errcode: 错误码，0 表示成功
 * - errmsg: 错误消息，成功时为 "成功！"
 * - data: 响应数据，失败时为 null
 *
 * 用法：
 * 1. 服务端所有接口必须返回此格式
 * 2. 客户端所有请求必须按此格式解析
 */
export interface YApiResponse<T = unknown> {
  errcode: number;
  errmsg: string;
  data: T;
}

/**
 * YApi 成功响应（工具函数）
 */
export function YApiSuccess<T>(data: T, errmsg = '成功！'): YApiResponse<T> {
  return {
    errcode: 0,
    errmsg,
    data,
  };
}

/**
 * YApi 错误响应（工具函数）
 */
export function YApiError(errcode: number, errmsg: string, data: unknown = null): YApiResponse<unknown> {
  return {
    errcode,
    errmsg,
    data,
  };
}

/**
 * YApi 常用错误码（对齐 YApi 官方）
 */
export enum YApiErrorCode {
  // 通用错误
  UNKNOWN_ERROR = 400,
  PARAM_ERROR = 401,
  UNAUTHORIZED = 402,
  FORBIDDEN = 403,
  NOT_FOUND = 404,

  // 业务错误
  PROJECT_NOT_FOUND = 460,
  INTERFACE_NOT_FOUND = 461,
  GROUP_NOT_FOUND = 462,
  USER_NOT_FOUND = 463,

  // 权限错误
  NO_PERMISSION = 480,
  NEED_LOGIN = 481,

  // 成功
  SUCCESS = 0,
}

/**
 * YApi 常用错误消息（对齐 YApi 官方）
 */
export const YApiErrorMsg = {
  [YApiErrorCode.UNKNOWN_ERROR]: '未知错误',
  [YApiErrorCode.PARAM_ERROR]: '参数错误',
  [YApiErrorCode.UNAUTHORIZED]: '未授权',
  [YApiErrorCode.FORBIDDEN]: '无权限',
  [YApiErrorCode.NOT_FOUND]: '资源不存在',

  [YApiErrorCode.PROJECT_NOT_FOUND]: '项目不存在',
  [YApiErrorCode.INTERFACE_NOT_FOUND]: '接口不存在',
  [YApiErrorCode.GROUP_NOT_FOUND]: '分组不存在',
  [YApiErrorCode.USER_NOT_FOUND]: '用户不存在',

  [YApiErrorCode.NO_PERMISSION]: '无操作权限',
  [YApiErrorCode.NEED_LOGIN]: '请先登录',

  [YApiErrorCode.SUCCESS]: '成功！',
};
