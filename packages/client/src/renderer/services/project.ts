/**
 * Project API service
 */
import request from './request';
import type { IProject, ICreateProject, IUpdateProject, IProjectEnv } from '@apis/shared';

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

  // ---- YApi-style APIs ----

  /** Get project environment variables */
  getEnv: (projectId: string) =>
    request.get<IProjectEnv[]>(`/api/projects/${projectId}/env`),

  /** Update project environment variables */
  updateEnv: (projectId: string, env: IProjectEnv[]) =>
    request.post<{ success: boolean }>(`/api/projects/${projectId}/env`, env),

  /** Get project tags */
  getTag: (projectId: string) =>
    request.get(`/api/projects/${projectId}/tag`),

  /** Update project tags */
  updateTag: (projectId: string, tag: { name: string; desc: string }[]) =>
    request.post<{ success: boolean }>(`/api/projects/${projectId}/tag`, tag),

  /** Get OpenAPI token */
  getToken: (projectId: string) =>
    request.get<{ token: string }>(`/api/projects/${projectId}/token`),

  /** Refresh OpenAPI token */
  refreshToken: (projectId: string) =>
    request.post<{ token: string }>(`/api/projects/${projectId}/token/refresh`),
};
