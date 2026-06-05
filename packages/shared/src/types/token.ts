/**
 * YApi Token 类型
 * 100% 对齐 YApi server/models/token.js
 */
export interface YApiToken {
  _id: number;
  project_id: number;
  token: string;
}
