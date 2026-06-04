/**
 * Auth store - Manages authentication state
 * Aligned with YApi response format
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { IUser } from '@apis/shared';

interface AuthState {
  isAuthenticated: boolean;
  user: IUser | null;
  accessToken: string | null;
  canRegister: boolean;
  setAuth: (params: {
    uid: string;
    email: string;
    username: string;
    role: string;
    type: string;
    study: boolean;
    accessToken: string;
    user?: IUser;
  }) => void;
  setAccessToken: (token: string) => void;
  setCanRegister: (canRegister: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      user: null,
      accessToken: null,
      canRegister: true, // default true, will be updated from API

      setAuth: (params) =>
        set({
          isAuthenticated: true,
          user: params.user || {
            _id: params.uid,
            email: params.email,
            username: params.username,
            role: params.role,
            type: params.type,
            study: params.study,
            createdAt: new Date(),
            updatedAt: new Date(),
          } as IUser,
          accessToken: params.accessToken,
        }),

      setAccessToken: (token) =>
        set({ accessToken: token }),

      setCanRegister: (canRegister) =>
        set({ canRegister }),

      logout: () =>
        set({
          isAuthenticated: false,
          user: null,
          accessToken: null,
        }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        user: state.user,
        accessToken: state.accessToken,
      }),
    },
  ),
);
