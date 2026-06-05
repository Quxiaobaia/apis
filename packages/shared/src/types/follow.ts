/**
 * YApi Follow 类型
 * 100% 对齐 YApi server/models/follow.js
 *
 * 说明：
 * - projectid / projectname: YApi 原始字段名（不是 project_id / project_name）
 * - icon: 项目图标（Emoji 或图标代码）
 * - color: 项目颜色标识
 */
export interface YApiFollow {
  _id: number;
  uid: number;
  projectid: number;
  projectname: string;
  icon: string;
  color: string;
}

/** 关注项目请求 */
export interface YApiFollowAddRequest {
  projectid: number;
  projectname: string;
  icon?: string;
  color?: string;
}

/** 取消关注请求 */
export interface YApiFollowDelRequest {
  projectid: number;
}
