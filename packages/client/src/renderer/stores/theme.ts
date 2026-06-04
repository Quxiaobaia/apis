/**
 * Theme Store - 暗黑/明亮模式切换
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { theme as antTheme } from 'antd';

type ThemeMode = 'system' | 'light' | 'dark';

interface ThemeState {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  /** 获取实际应用的主题算法 */
  getThemeAlgorithm: () => any;
  /** 是否为暗色模式 */
  getIsDark: () => boolean;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      mode: 'system',

      setMode: (mode) => set({ mode }),

      getThemeAlgorithm: () => {
        const mode = get().mode;
        if (mode === 'dark') return antTheme.darkAlgorithm;
        if (mode === 'light') return antTheme.defaultAlgorithm;
        // system - 根据系统偏好
        if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
          return antTheme.darkAlgorithm;
        }
        return antTheme.defaultAlgorithm;
      },

      getIsDark: () => {
        const mode = get().mode;
        if (mode === 'dark') return true;
        if (mode === 'light') return false;
        if (typeof window !== 'undefined') {
          return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
        }
        return false;
      },
    }),
    {
      name: 'apis-theme-store',
    }
  )
);

export default useThemeStore;
