/**
 * API Group service
 */
import request from './request';
import type { IApiGroup, ICreateGroup, IUpdateGroup } from '@apis/shared';

export const groupApi = {
  /** List all groups in a project */
  listByProject: (projectId: string) =>
    request.get<IApiGroup[]>(`/api/groups/project/${projectId}`),

  /** Create a new group */
  create: (data: ICreateGroup) =>
    request.post<IApiGroup>('/api/groups', data),

  /** Update a group */
  update: (groupId: string, data: IUpdateGroup) =>
    request.patch<IApiGroup>(`/api/groups/${groupId}`, data),

  /** Delete a group */
  delete: (groupId: string) =>
    request.delete(`/api/groups/${groupId}`),
};
