/**
 * YApi 统一响应格式
 * 100% 对齐 YApi server/utils/commons.js resReturn()
 *
 * 响应格式: { errcode: Number, errmsg: String, data: any }
 */

export interface YApiResponse<T = any> {
  errcode: number;
  errmsg: string;
  data: T;
}

/**
 * 统一成功响应
 * 对齐 YApi commons.resReturn(data, num, errmsg)
 */
export function resReturn<T>(data: T, num?: number, errmsg?: string): YApiResponse<T> {
  return {
    errcode: num || 0,
    errmsg: errmsg || '成功！',
    data,
  };
}

/**
 * 错误响应快捷方法
 */
export function resError<T = null>(
  errcode: number,
  errmsg: string,
  data: T = null as T,
): YApiResponse<T> {
  return {
    errcode,
    errmsg,
    data,
  };
}

/**
 * YApi 专用错误码
 * 对齐 YApi base.js 中的各种错误码
 */
export const YApiErrorCode = {
  /** 未登录 */
  NOT_LOGIN: 40011,
  /** Token 无效 */
  INVALID_TOKEN: 42014,
  /** 无权限 */
  NO_PERMISSION: 402,
  /** 密码错误 */
  WRONG_PASSWORD: 405,
  /** 用户不存在 */
  USER_NOT_FOUND: 404,
  /** 邮箱已注册 */
  EMAIL_EXISTS: 401,
  /** 参数错误 */
  BAD_REQUEST: 400,
} as const;
