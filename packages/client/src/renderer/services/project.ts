/**
 * Project API service
 */
import request from './request';
import type { IProject, ICreateProject, IUpdateProject } from '@apis/shared';

export const projectApi = {
  list: () =>
    request.get<IProject[]>('/api/projects'),

  listByTeam: (teamId: string) =>
    request.get<IProject[]>(`/api/projects/team/${teamId}`),

  get: (projectId: string) =>
    request.get<IProject>(`/api/projects/${projectId}`),

  create: (data: ICreateProject) =>
    request.post<IProject>('/api/projects', data),

  update: (projectId: string, data: IUpdateProject) =>
    request.patch<IProject>(`/api/projects/${projectId}`, data),

  delete: (projectId: string) =>
    request.delete(`/api/projects/${projectId}`),

  addMember: (projectId: string, userId: string, role: string) =>
    request.post(`/api/projects/${projectId}/members`, { userId, role }),

  removeMember: (projectId: string, userId: string) =>
    request.delete(`/api/projects/${projectId}/members/${userId}`),
};
