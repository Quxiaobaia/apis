/**
 * Follow API service - User's followed projects
 */
import request from './request';

export interface IFollow {
  _id: string;
  uid: string;
  projectId: string;
  projectName: string;
  icon?: string;
  color?: string;
  addTime: number;
  upTime: number;
}

export const followApi = {
  list: () =>
    request.get<IFollow[]>('/api/follows'),

  add: (data: { projectId: string; projectName: string; icon?: string; color?: string }) =>
    request.post<IFollow>('/api/follows', data),

  remove: (followId: string) =>
    request.delete(`/api/follows/${followId}`),
};
