/**
 * Interface API service
 * Routes: /api/interface/*
 */
import request from './request';
import type {
  YApiInterface,
  YApiInterfaceAddRequest,
  YApiInterfaceUpdateRequest,
  YApiInterfaceCat,
  YApiInterfaceCatAddRequest,
  YApiInterfaceCatUpdateRequest,
} from '@apis/shared';

export const interfaceApi = {
  // ====== Interface CRUD ======
  get: (id: number) => request.get<YApiInterface>('/api/interface/get', { params: { id } }),

  getList: (params: {
    project_id: number;
    catid?: string | number;
    page?: number;
    limit?: number;
    status?: string;
    tag?: string;
  }) => request.get<{ list: YApiInterface[]; count: number; total: number }>('/api/interface/list', { params }),

  getListMenu: (projectId: number) =>
    request.get<YApiInterfaceCat[]>('/api/interface/list_menu', {
      params: { project_id: projectId },
    }),

  getListCat: (projectId: number, catid: number | string, page?: number, limit?: number) =>
    request.get<{ list: YApiInterface[]; count: number; total: number }>('/api/interface/list_cat', {
      params: { project_id: projectId, catid, page, limit },
    }),

  add: (data: YApiInterfaceAddRequest) => request.post('/api/interface/add', data),

  update: (data: YApiInterfaceUpdateRequest) => request.post('/api/interface/up', data),

  delete: (id: number) => request.post('/api/interface/del', { id }),

  save: (data: YApiInterfaceAddRequest) => request.post('/api/interface/save', data),

  schema2json: (data: { schema: string }) => request.post('/api/interface/schema2json', data),

  // ====== Category CRUD ======
  addCat: (data: YApiInterfaceCatAddRequest) => request.post('/api/interface/add_cat', data),

  updateCat: (data: YApiInterfaceCatUpdateRequest) => request.post('/api/interface/up_cat', data),

  deleteCat: (catid: number) => request.post('/api/interface/del_cat', { catid }),
};
