/**
 * Project API service
 * Routes: /api/project/*
 */
import request from './request';
import type {
  YApiProject,
  YApiProjectAddRequest,
  YApiProjectUpdateRequest,
  YApiProjectAddMemberRequest,
  YApiProjectDelMemberRequest,
  YApiProjectChangeRoleRequest,
  YApiProjectChangeEmailNoticeRequest,
  YApiProjectEnvRequest,
} from '@apis/shared';

export const projectApi = {
  getList: (groupId: number, page = 1, limit = 10) =>
    request.get<{ list: YApiProject[]; total: number }>('/api/project/list', {
      params: { group_id: groupId, page, limit },
    }),

  get: (id: number) => request.get<YApiProject>('/api/project/get', { params: { id } }),

  add: (data: YApiProjectAddRequest) => request.post('/api/project/add', data),

  update: (data: YApiProjectUpdateRequest) => request.post('/api/project/up', data),

  delete: (id: number) => request.post('/api/project/del', { id }),

  upset: (data: { id: number; icon?: string; color?: string }) =>
    request.post('/api/project/upset', data),

  getMemberList: (id: number) =>
    request.get<
      Array<{ _id: number; uid: number; username: string; email: string; role: string }>
    >('/api/project/get_member_list', { params: { id } }),

  addMember: (data: YApiProjectAddMemberRequest) => request.post('/api/project/add_member', data),

  delMember: (data: YApiProjectDelMemberRequest) => request.post('/api/project/del_member', data),

  changeMemberRole: (data: YApiProjectChangeRoleRequest) =>
    request.post('/api/project/change_member_role', data),

  changeMemberEmailNotice: (data: YApiProjectChangeEmailNoticeRequest) =>
    request.post('/api/project/change_member_email_notice', data),

  getEnv: (projectId: number) =>
    request.get<Array<{ name: string; domain: string; header: unknown[]; global: unknown[] }>>(
      '/api/project/get_env',
      { params: { project_id: projectId } },
    ),

  updateEnv: (data: YApiProjectEnvRequest) => request.post('/api/project/up_env', data),

  getToken: (projectId: number) =>
    request.get('/api/project/token', { params: { project_id: projectId } }),

  updateToken: (projectId: number) =>
    request.get('/api/project/update_token', { params: { project_id: projectId } }),
};
