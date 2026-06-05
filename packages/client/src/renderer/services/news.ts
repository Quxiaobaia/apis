/**
 * News / Log API service
 * Routes: /api/log/*
 */
import request from './request';
import type { YApiLog } from '@apis/shared';

export const newsApi = {
  getList: (typeid: number, type: string, page = 1, limit = 10, selectValue?: string) =>
    request.get<{ list: YApiLog[]; total: number }>('/api/log/list', {
      params: { typeid, type, page, limit, selectValue },
    }),
};
