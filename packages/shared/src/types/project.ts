/**
 * YApi Project 类型
 * 100% 对齐 YApi server/models/project.js
 */
import type { ProjectEnvHeader, ProjectEnvGlobal, ProjectEnv, ProjectTag, ProjectMember } from './project-detail.js';

// ---- 详细子类型（避免循环引用，独立文件定义） ----
export { ProjectEnvHeader, ProjectEnvGlobal, ProjectEnv, ProjectTag, ProjectMember };

/**
 * YApi 项目文档（数据库结构）
 * 字段名严格对齐 YApi project.js
 */
export interface YApiProject {
  _id: number;
  uid: number;
  name: string;
  desc: string;
  basepath: string;
  switch_notice: boolean;
  group_id: number; // 所属分组 ID（注意：YApi 字段名是 group_id）
  project_type: 'public' | 'private';
  members: ProjectMember[];
  env: ProjectEnv[];
  icon: string;
  color: string;
  add_time: number;
  up_time: number;
  pre_script: string;
  after_script: string;
  project_mock_script: string;
  is_mock_open: boolean;
  strice: boolean; // YApi 源码错字，意为 strict
  is_json5: boolean;
  tag: ProjectTag[];
}

/** 项目公开信息（不含敏感字段） */
export interface YApiProjectPublic {
  _id: number;
  uid: number;
  name: string;
  desc: string;
  basepath: string;
  switch_notice: boolean;
  group_id: number;
  project_type: 'public' | 'private';
  env: ProjectEnv[];
  icon: string;
  color: string;
  add_time: number;
  up_time: number;
  tag: ProjectTag[];
  is_mock_open: boolean;
}

/** 创建项目请求 */
export interface YApiProjectAddRequest {
  name: string;
  basepath: string;
  group_id: number;
  icon?: string;
  color?: string;
  project_type?: 'public' | 'private';
  desc?: string;
  tag?: ProjectTag[];
}

/** 更新项目请求 */
export interface YApiProjectUpdateRequest {
  id: number;
  name?: string;
  basepath?: string;
  desc?: string;
  icon?: string;
  color?: string;
  switch_notice?: boolean;
  pre_script?: string;
  after_script?: string;
  project_mock_script?: string;
  is_mock_open?: boolean;
  strice?: boolean;
  is_json5?: boolean;
  tag?: ProjectTag[];
}

/** 添加项目成员请求 */
export interface YApiProjectAddMemberRequest {
  id: number;
  member_uids: number[];
  role?: string;
}

/** 删除项目成员请求 */
export interface YApiProjectDelMemberRequest {
  id: number;
  member_uid: number;
}

/** 变更成员角色请求 */
export interface YApiProjectChangeRoleRequest {
  id: number;
  member_uid: number;
  role: string;
}

/** 变更成员邮件通知请求 */
export interface YApiProjectChangeEmailNoticeRequest {
  id: number;
  member_uid: number;
  notice: boolean;
}

/** 更新环境变量请求 */
export interface YApiProjectEnvRequest {
  id: number;
  env: ProjectEnv[];
}
