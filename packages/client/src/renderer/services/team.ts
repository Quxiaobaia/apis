/**
 * Team API service
 */
import request from './request';

export interface ITeam {
  _id: string;
  name: string;
  description?: string;
  icon?: string;
  owner: string | { _id: string; username: string; email: string; avatar?: string };
  members: Array<{ user: string | { _id: string; username: string; email: string; avatar?: string }; role: string; joinedAt?: string }>;
  memberCount?: number;
  createdAt: string;
  updatedAt: string;
}

export const teamApi = {
  list: () =>
    request.get<ITeam[]>('/api/teams'),

  /** Get my teams (same as list, convenience alias) */
  getMyTeams: () =>
    request.get<ITeam[]>('/api/teams'),

  get: (teamId: string) =>
    request.get<ITeam>(`/api/teams/${teamId}`),

  create: (data: { name: string; description?: string }) =>
    request.post<ITeam>('/api/teams', data),

  update: (teamId: string, data: { name?: string; description?: string; type?: string }) =>
    request.patch<ITeam>(`/api/teams/${teamId}`, data),

  delete: (teamId: string) =>
    request.delete(`/api/teams/${teamId}`),

  /** Get team members */
  getMembers: (teamId: string) =>
    request.get<any[]>(`/api/teams/${teamId}/members`),

  addMember: (teamId: string, userId: string, role: string) =>
    request.post(`/api/teams/${teamId}/members`, { userId, role }),

  removeMember: (teamId: string, userId: string) =>
    request.delete(`/api/teams/${teamId}/members/${userId}`),

  updateMemberRole: (teamId: string, userId: string, role: string) =>
    request.patch(`/api/teams/${teamId}/members/${userId}/role`, { role }),

  /** Get team logs (placeholder) */
  getLogs: (teamId: string, page?: number, limit?: number) =>
    request.get<any[]>(`/api/teams/${teamId}/logs`, { params: { page, limit } }),
};
