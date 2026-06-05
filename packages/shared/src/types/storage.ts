/**
 * YApi Storage 类型
 * 100% 对齐 YApi server/models/storage.js
 */
export interface YApiStorage {
  _id: number;
  key: number;
  data: string; // JSON.stringify 后的数据
}
