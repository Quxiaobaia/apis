/**
 * Group API service
 * Routes: /api/group/*
 */
import request from './request';
import type {
  YApiGroup,
  YApiGroupAddRequest,
  YApiGroupUpdateRequest,
  YApiGroupAddMemberRequest,
  YApiGroupDelMemberRequest,
  YApiGroupChangeRoleRequest,
} from '@apis/shared';

export const groupApi = {
  getList: () => request.get<YApiGroup[]>('/api/group/list'),

  getMyGroup: () => request.get<YApiGroup>('/api/group/get_mygroup'),

  get: (id: number) => request.get<YApiGroup>('/api/group/get', { params: { id } }),

  add: (data: YApiGroupAddRequest) => request.post('/api/group/add', data),

  update: (data: YApiGroupUpdateRequest) => request.post('/api/group/up', data),

  delete: (id: number) => request.post('/api/group/del', { id }),

  getMemberList: (id: number) =>
    request.get<
      Array<{ _id: number; uid: number; username: string; email: string; role: string }>
    >('/api/group/get_member_list', { params: { id } }),

  addMember: (data: YApiGroupAddMemberRequest) => request.post('/api/group/add_member', data),

  delMember: (data: YApiGroupDelMemberRequest) => request.post('/api/group/del_member', data),

  changeMemberRole: (data: YApiGroupChangeRoleRequest) =>
    request.post('/api/group/change_member_role', data),
};
