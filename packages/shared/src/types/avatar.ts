/**
 * YApi Avatar 类型
 * 100% 对齐 YApi server/models/avatar.js
 */
export interface YApiAvatar {
  _id: number;
  uid: number;
  basecode: string; // base64 编码的图片数据
  type: string; // 'png' | 'jpg' | 'gif'
}
