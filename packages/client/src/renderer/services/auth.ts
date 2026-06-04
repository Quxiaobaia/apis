/**
 * Auth API service
 * Response format aligned with YApi
 */
import request from './request';
import type { IAuthResponse, ILoginRequest, ICreateUser, IUser } from '@apis/shared';

export const authApi = {
  login: (data: ILoginRequest) =>
    request.post<{
      uid: string;
      email: string;
      username: string;
      role: string;
      type: string;
      study: boolean;
      accessToken: string;
    }>('/api/auth/login', data),

  register: (data: ICreateUser) =>
    request.post<{
      uid: string;
      email: string;
      username: string;
      role: string;
      type: string;
      study: boolean;
      accessToken: string;
    }>('/api/auth/register', data),

  logout: () =>
    request.post('/api/auth/logout'),

  refresh: () =>
    request.post<{ accessToken: string }>('/api/auth/refresh'),

  getMe: () =>
    request.get<IUser>('/api/auth/me'),

  /** Check if registration is allowed (YApi: yapi.WEBCONFIG.closeRegister) */
  checkCanRegister: () =>
    request.get<{ canRegister: boolean }>('/api/auth/can-register'),
};
