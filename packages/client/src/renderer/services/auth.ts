/**
 * Auth & User API service
 */
import request from './request';

export const authApi = {
  // ====== Auth (existing routes) ======
  login: (data: { email: string; password: string }) =>
    request.post<{
      uid: number;
      email: string;
      username: string;
      role: string;
      type: string;
      study: boolean;
    }>('/api/user/login', data),

  loginLdap: (data: { email: string; password: string }) =>
    request.post<{
      uid: number;
      email: string;
      username: string;
      role: string;
      type: string;
      study: boolean;
    }>('/api/user/login_by_ldap', data),

  register: (data: { email: string; username: string; password: string }) =>
    request.post<{
      uid: number;
      email: string;
      username: string;
      role: string;
      type: string;
      study: boolean;
    }>('/api/user/reg', data),

  logout: () => request.get('/api/user/logout'),

  checkLoginStatus: () =>
    request.get<{
      uid: number;
      email: string;
      username: string;
      role: string;
      type: string;
      study: boolean;
    }>('/api/user/status'),

  // ====== User CRUD ======
  search: (q: string) =>
    request.get<
      Array<{
        _id: number;
        email: string;
        username: string;
        role: string;
        add_time: number;
        up_time: number;
        type: string;
      }>
    >('/api/user/search', { params: { q } }),

  getUserInfo: (uid: number) =>
    request.get<{
      _id: number;
      email: string;
      username: string;
      role: string;
      add_time: number;
      up_time: number;
      type: string;
      study: boolean;
    }>('/api/user/find', { params: { id: uid } }),

  updateUser: (uid: number, data: Partial<{ username: string; role: string; type: string }>) =>
    request.post('/api/user/update', { id: uid, ...data }),

  deleteUser: (uid: number) => request.post('/api/user/del', { id: uid }),

  changePassword: (data: { uid: number; old_password: string; password: string }) =>
    request.post('/api/user/change_password', data),

  getUserList: (page?: number, limit?: number) =>
    request.get<{
      count: number;
      total: number;
      list: Array<{
        _id: number;
        email: string;
        username: string;
        role: string;
        add_time: number;
        type: string;
      }>;
    }>('/api/user/list', { params: { page, limit } }),

  updateStudy: () => request.get('/api/user/up_study'),

  getAvatarUrl: (uid: number) => `/api/user/avatar?uid=${uid}`,

  uploadAvatar: (basecode: string) =>
    request.post('/api/user/upload_avatar', { basecode }),
};
