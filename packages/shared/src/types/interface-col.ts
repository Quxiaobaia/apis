/**
 * YApi 测试断言类型
 * 对齐 YApi interfaceCol.js 检查配置
 */
export interface YApiCheckResponseField {
  name: string;
  value: string;
  enable: boolean;
}

export interface YApiCheckScript {
  content: string;
  enable: boolean;
}

/**
 * YApi 测试集合类型
 * 100% 对齐 YApi server/models/interfaceCol.js
 */
export interface YApiInterfaceCol {
  _id: number;
  name: string;
  uid: number;
  project_id: number;
  desc: string;
  add_time: number;
  up_time: number;
  index: number;
  test_report: string; // JSON 字符串
  checkHttpCodeIs200: boolean;
  checkResponseSchema: boolean;
  checkResponseField: YApiCheckResponseField | null;
  checkScript: YApiCheckScript | null;
}

/** 创建测试集合请求 */
export interface YApiInterfaceColAddRequest {
  name: string;
  project_id: number;
  desc?: string;
}

/** 更新测试集合请求 */
export interface YApiInterfaceColUpdateRequest {
  col_id: number;
  name?: string;
  desc?: string;
}
