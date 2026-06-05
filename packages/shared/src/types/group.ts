/**
 * YApi 分组成员类型
 * 对齐 YApi group.js members 数组元素
 */
export interface YApiGroupMember {
  uid: number;
  role: string; // 'owner' | 'dev'
  username: string;
  email: string;
}

/**
 * YApi 自定义字段
 * 对齐 YApi group.js custom_field1
 */
export interface YApiCustomField {
  name: string;
  enable: boolean;
}

/**
 * YApi 分组（Group）类型
 * 100% 对齐 YApi server/models/group.js
 */
export interface YApiGroup {
  _id: number;
  uid: number; // 创建者用户 ID
  group_name: string;
  group_desc: string;
  add_time: number;
  up_time: number;
  type: 'public' | 'private';
  members: YApiGroupMember[];
  custom_field1: YApiCustomField | null;
}

/** 创建分组请求 */
export interface YApiGroupAddRequest {
  group_name: string;
  group_desc?: string;
  type?: 'public' | 'private';
}

/** 更新分组请求 */
export interface YApiGroupUpdateRequest {
  id: number;
  group_name?: string;
  group_desc?: string;
  custom_field1?: YApiCustomField;
}

/** 添加成员请求 */
export interface YApiGroupAddMemberRequest {
  id: number;
  member_uids: number[];
  role?: 'owner' | 'dev';
}

/** 删除成员请求 */
export interface YApiGroupDelMemberRequest {
  id: number;
  member_uid: number;
}

/** 变更成员角色请求 */
export interface YApiGroupChangeRoleRequest {
  id: number;
  member_uid: number;
  role: 'owner' | 'dev';
}
