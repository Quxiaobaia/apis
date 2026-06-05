/**
 * YApi Log 类型
 * 100% 对齐 YApi server/models/log.js
 */
export interface YApiLog {
  _id: number;
  uid: number;
  typeid: number;
  type: 'user' | 'group' | 'interface' | 'project' | 'other' | 'interface_col';
  content: string;
  username: string;
  add_time: number;
  data: unknown; // Mixed 类型，存储原始操作数据
}
