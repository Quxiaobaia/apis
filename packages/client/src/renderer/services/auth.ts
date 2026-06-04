/**
 * Auth API service
 */
import request from './request';
import type { IAuthResponse, ILoginRequest, ICreateUser, IUser } from '@apis/shared';

export const authApi = {
  login: (data: ILoginRequest) =>
    request.post<IAuthResponse>('/api/auth/login', data),

  register: (data: ICreateUser) =>
    request.post<IAuthResponse>('/api/auth/register', data),

  logout: () =>
    request.post('/api/auth/logout'),

  refresh: () =>
    request.post<{ accessToken: string }>('/api/auth/refresh'),

  getMe: () =>
    request.get<IUser>('/api/auth/me'),
};
