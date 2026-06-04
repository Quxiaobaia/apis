/**
 * Environment store - 环境变量管理和当前环境切换
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { IEnvironment } from '@apis/shared';

interface EnvironmentState {
  environments: IEnvironment[];
  currentEnvironmentId: string | null;
  setEnvironments: (environments: IEnvironment[]) => void;
  setCurrentEnvironment: (id: string | null) => void;
  addEnvironment: (env: IEnvironment) => void;
  updateEnvironment: (id: string, data: Partial<IEnvironment>) => void;
  removeEnvironment: (id: string) => void;
}

export const useEnvironmentStore = create<EnvironmentState>()(
  persist(
    (set) => ({
      environments: [],
      currentEnvironmentId: null,

      setEnvironments: (environments) => set({ environments }),
      setCurrentEnvironment: (id) => set({ currentEnvironmentId: id }),

      addEnvironment: (env) =>
        set((state) => ({ environments: [...state.environments, env] })),

      updateEnvironment: (id, data) =>
        set((state) => ({
          environments: state.environments.map((e: any) =>
            e._id === id ? { ...e, ...data } : e
          ),
        })),

      removeEnvironment: (id) =>
        set((state) => ({
          environments: state.environments.filter((e: any) => e._id !== id),
          currentEnvironmentId:
            state.currentEnvironmentId === id ? null : state.currentEnvironmentId,
        })),
    }),
    {
      name: 'apis-environment-store',
      partialize: (state) => ({
        currentEnvironmentId: state.currentEnvironmentId,
      }),
    }
  )
);

// Selector 计算当前环境
export const useCurrentEnvironment = () =>
  useEnvironmentStore((s) =>
    s.currentEnvironmentId
      ? (s.environments as any[]).find((e) => e._id === s.currentEnvironmentId) || null
      : null
  );

export default useEnvironmentStore;
