/**
 * Follow API service
 * Routes: /api/follow/*
 */
import request from './request';
import type { YApiFollow, YApiFollowAddRequest, YApiFollowDelRequest } from '@apis/shared';

export const followApi = {
  getList: () => request.get<YApiFollow[]>('/api/follow/list'),

  add: (data: YApiFollowAddRequest) => request.post('/api/follow/add', data),

  del: (data: YApiFollowDelRequest) => request.post('/api/follow/del', data),
};
