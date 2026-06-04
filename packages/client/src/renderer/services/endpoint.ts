/**
 * Endpoint API service
 */
import request from './request';
import type { IApiEndpoint, ICreateEndpoint, IUpdateEndpoint } from '@apis/shared';

export interface ICatMenuData {
  categories: {
    _id: string;
    name: string;
    project: string;
    parent: string | null;
    sort: number;
    desc?: string;
  }[];
  endpoints: {
    _id: string;
    name: string;
    method: string;
    path: string;
    group: string;
    project: string;
    sort: number;
    status: string;
    apiOpened: boolean;
  }[];
}

export const endpointApi = {
  /** List all endpoints in a project */
  listByProject: (projectId: string) =>
    request.get<IApiEndpoint[]>(`/api/endpoints/project/${projectId}`),

  /** List endpoints in a group */
  listByGroup: (groupId: string) =>
    request.get<IApiEndpoint[]>(`/api/endpoints/group/${groupId}`),

  /** Get endpoint details */
  get: (endpointId: string) =>
    request.get<IApiEndpoint>(`/api/endpoints/${endpointId}`),

  /** Create a new endpoint */
  create: (data: ICreateEndpoint & { project: string }) =>
    request.post<IApiEndpoint>('/api/endpoints', data),

  /** Update an endpoint */
  update: (endpointId: string, data: IUpdateEndpoint) =>
    request.patch<IApiEndpoint>(`/api/endpoints/${endpointId}`, data),

  /** Delete an endpoint */
  delete: (endpointId: string) =>
    request.delete(`/api/endpoints/${endpointId}`),

  /** YApi-style: get interface tree menu (flat categories + endpoints) */
  getCatMenu: (projectId: string) =>
    request.get<ICatMenuData>(`/api/endpoints/cat_menu/${projectId}`),

  /** YApi-style: list endpoints by category */
  listByCat: (projectId: string, catId?: string) =>
    request.get<IApiEndpoint[]>(`/api/endpoints/list_cat/${projectId}`, { params: catId ? { catId } : {} }),
};
