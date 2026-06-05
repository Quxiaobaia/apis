/**
 * YApi User 类型
 * 100% 对齐 YApi server/models/user.js
 *
 * 说明：
 * - _id 是 Number 类型（自增 ID）
 * - add_time / up_time 是 Unix 时间戳（Number）
 * - password / passsalt 仅在内部使用，不对外暴露
 * - role: 'admin' = 系统管理员，其他为普通用户
 * - type: 'site' = 网站注册，'third' = 第三方登录
 * - study: 新手引导状态（false=未完成）
 */

/** YApi 用户文档（数据库结构） */
export interface YApiUser {
  _id: number;
  email: string;
  password: string; // SHA1(passsalt + password)
  passsalt: string;
  username: string;
  role: string;
  add_time: number;
  up_time: number;
  type: 'site' | 'third';
  study: boolean;
}

/** YApi 用户公开信息（不包含密码/盐值） */
export interface YApiUserPublic {
  _id: number;
  email: string;
  username: string;
  role: string;
  add_time: number;
  up_time: number;
  type: 'site' | 'third';
  study: boolean;
}

/** 登录请求 */
export interface YApiLoginRequest {
  email: string;
  password: string;
}

/** 注册请求 */
export interface YApiRegRequest {
  email: string;
  password: string;
  username: string;
}

/** 登录响应（YApi 格式） */
export interface YApiLoginResponse {
  uid: number;
  email: string;
  username: string;
  role: string;
  add_time: number;
  up_time: number;
  type: string;
  study: boolean;
}

/** 更新用户请求 */
export interface YApiUserUpdateRequest {
  old_password?: string;
  password?: string;
}

/** 修改密码请求 */
export interface YApiChangePasswordRequest {
  old_password: string;
  new_password: string;
}

/** 用户搜索请求 */
export interface YApiUserSearchRequest {
  q: string;
}
