/**
 * Axios instance with interceptors for authentication and YApi error handling
 */
import axios from 'axios';
import { message } from 'antd';
import { useAuthStore } from '../stores/auth';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const request = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - attach access token
request.interceptors.request.use(
  (config) => {
    const { accessToken } = useAuthStore.getState();
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor - handle YApi errcode/errmsg and token refresh
request.interceptors.response.use(
  (response) => {
    const data = response.data;

    // Handle YApi response format: { errcode, errmsg, data }
    if (data && typeof data.errcode !== 'undefined') {
      if (data.errcode === 0) {
        // Success - unwrap and return just the data
        return { ...response, data: data.data };
      }

      // YApi business error
      const errmsg =
        data.errcode === 40011
          ? '请登录后再操作'
          : data.errmsg || '请求失败';

      message.error(errmsg);

      // 40011 = not logged in → 仅清除登录状态
      // 不用 window.location.href 硬跳转，交给 AuthGuard 通过 React Router 处理
      if (data.errcode === 40011) {
        useAuthStore.getState().logout();
      }

      return Promise.reject(new Error(errmsg));
    }

    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // Handle 401 for token refresh
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const response = await axios.post(
          `${API_BASE_URL}/api/auth/refresh`,
          {},
          {
            withCredentials: true,
            headers: { 'Content-Type': 'application/json' },
          },
        );

        const { accessToken } = response.data;
        useAuthStore.getState().setAccessToken(accessToken);

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return request(originalRequest);
      } catch (refreshError) {
        useAuthStore.getState().logout();
        return Promise.reject(refreshError);
      }
    }

    // Generic HTTP error
    const errMsg =
      error.response?.data?.errmsg ||
      error.response?.data?.message ||
      error.message ||
      '网络请求失败';
    message.error(errMsg);

    return Promise.reject(error);
  },
);

export default request;
