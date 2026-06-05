/**
 * Auth store - Authentication, user, breadcrumb, and UI state
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authApi } from '../services/auth';

export interface IUser {
  _id: number;
  email: string;
  username: string;
  role: string;
  type: string;
  study: boolean;
}

export interface BreadcrumbItem {
  name: string;
  href?: string;
}

interface AuthState {
  // Existing
  isAuthenticated: boolean;
  user: IUser | null;
  accessToken: string | null;
  canRegister: boolean;

  // Auth actions
  setAuth: (params: {
    uid: number;
    email: string;
    username: string;
    role: string;
    type: string;
    study: boolean;
  }) => void;
  setAccessToken: (token: string) => void;
  setCanRegister: (canRegister: boolean) => void;
  logout: () => void;

  // Enhanced: Async auth actions
  checkLoginStatus: () => Promise<void>;
  login: (data: { email: string; password: string }) => Promise<void>;
  loginLdap: (data: { email: string; password: string }) => Promise<void>;
  register: (data: { email: string; username: string; password: string }) => Promise<void>;

  // Enhanced: New state
  isLDAP: boolean;
  loginWrapActiveKey: string;
  breadcrumb: BreadcrumbItem[];
  studyTip: number;
  imageUrl: string;

  // Enhanced: New actions
  setLoginWrapActiveKey: (key: string) => void;
  setBreadcrumb: (data: BreadcrumbItem[]) => void;
  setStudyTip: () => void;
  finishStudy: () => void;
  setImageUrl: (url: string) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // ====== Existing state ======
      isAuthenticated: false,
      user: null,
      accessToken: null,
      canRegister: true,

      // ====== Existing actions ======
      setAuth: (params) =>
        set({
          isAuthenticated: true,
          user: {
            _id: params.uid,
            email: params.email,
            username: params.username,
            role: params.role,
            type: params.type,
            study: params.study,
          },
          accessToken: undefined, // Cookie-based auth for YApi mode
        }),

      setAccessToken: (token) => set({ accessToken: token }),

      setCanRegister: (canRegister) => set({ canRegister }),

      logout: () => {
        set({
          isAuthenticated: false,
          user: null,
          accessToken: null,
          breadcrumb: [],
        });
      },

      // ====== Enhanced: Async actions ======
      checkLoginStatus: async () => {
        // 防止并发重复调用
        const state = get() as AuthState & { _checkingLogin?: boolean };
        if ((state as any)._checkingLogin) return;
        (set as any)({ _checkingLogin: true });
        try {
          const res = await authApi.checkLoginStatus();
          if (res.data) {
            set({
              isAuthenticated: true,
              user: {
                _id: res.data.uid,
                email: res.data.email,
                username: res.data.username,
                role: res.data.role,
                type: res.data.type,
                study: res.data.study,
              },
              _checkingLogin: undefined as any,
            });
          } else {
            (set as any)({ _checkingLogin: undefined });
          }
        } catch {
          set({ isAuthenticated: false, user: null });
          (set as any)({ _checkingLogin: undefined });
        }
      },

      login: async (data) => {
        const res = await authApi.login(data);
        if (res.data) {
          set({
            isAuthenticated: true,
            user: {
              _id: res.data.uid,
              email: res.data.email,
              username: res.data.username,
              role: res.data.role,
              type: res.data.type,
              study: res.data.study,
            },
          });
        }
      },

      loginLdap: async (data) => {
        const res = await authApi.loginLdap(data);
        if (res.data) {
          set({
            isAuthenticated: true,
            user: {
              _id: res.data.uid,
              email: res.data.email,
              username: res.data.username,
              role: res.data.role,
              type: res.data.type,
              study: res.data.study,
            },
          });
        }
      },

      register: async (data) => {
        const res = await authApi.register(data);
        if (res.data) {
          set({
            isAuthenticated: true,
            user: {
              _id: res.data.uid,
              email: res.data.email,
              username: res.data.username,
              role: res.data.role,
              type: res.data.type,
              study: res.data.study,
            },
          });
        }
      },

      // ====== Enhanced: New state ======
      isLDAP: false,
      loginWrapActiveKey: '1',
      breadcrumb: [],
      studyTip: 0,
      imageUrl: '',

      // ====== Enhanced: New actions ======
      setLoginWrapActiveKey: (key) => set({ loginWrapActiveKey: key }),

      setBreadcrumb: (data) => set({ breadcrumb: data }),

      setStudyTip: () => set((s) => ({ studyTip: s.studyTip + 1 })),

      finishStudy: () => {
        authApi.updateStudy().catch(() => {});
        const user = get().user;
        if (user) {
          set({ user: { ...user, study: true } });
        }
      },

      setImageUrl: (url) => set({ imageUrl: url }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        // 不持久化 isAuthenticated 和 user
        // 每次启动都通过 checkLoginStatus() 重新检查
        accessToken: state.accessToken,
        canRegister: state.canRegister,
        isLDAP: state.isLDAP,
      }),
    },
  ),
);
