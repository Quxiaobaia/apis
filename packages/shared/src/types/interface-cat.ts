/**
 * YApi 接口分类类型
 * 100% 对齐 YApi server/models/interfaceCat.js
 */
export interface YApiInterfaceCat {
  _id: number;
  name: string;
  uid: number; // 创建者用户 ID
  project_id: number;
  desc: string;
  add_time: number;
  up_time: number;
  index: number;
}

/** 创建分类请求 */
export interface YApiInterfaceCatAddRequest {
  name: string;
  project_id: number;
  desc?: string;
}

/** 更新分类请求 */
export interface YApiInterfaceCatUpdateRequest {
  catid: number;
  name?: string;
  desc?: string;
  project_id?: number;
}
