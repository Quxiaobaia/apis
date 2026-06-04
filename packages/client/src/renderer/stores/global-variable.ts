/**
 * Global Variables Store - 跨项目全局变量管理
 */
import { create } from 'zustand';

export interface GlobalVariable {
  _id: string;
  user: string;
  key: string;
  value: string;
  description: string;
  isSecret: boolean;
  sort: number;
}

interface GlobalVariableState {
  globalVariables: GlobalVariable[];
  loading: boolean;
  setGlobalVariables: (variables: GlobalVariable[]) => void;
  addGlobalVariable: (variable: GlobalVariable) => void;
  updateGlobalVariable: (id: string, data: Partial<GlobalVariable>) => void;
  removeGlobalVariable: (id: string) => void;
  setLoading: (loading: boolean) => void;
}

export const useGlobalVariableStore = create<GlobalVariableState>((set) => ({
  globalVariables: [],
  loading: false,

  setGlobalVariables: (globalVariables) => set({ globalVariables }),
  setLoading: (loading) => set({ loading }),

  addGlobalVariable: (variable) =>
    set((state) => ({ globalVariables: [...state.globalVariables, variable] })),

  updateGlobalVariable: (id, data) =>
    set((state) => ({
      globalVariables: state.globalVariables.map((v) =>
        v._id === id ? { ...v, ...data } : v
      ),
    })),

  removeGlobalVariable: (id) =>
    set((state) => ({
      globalVariables: state.globalVariables.filter((v) => v._id !== id),
    })),
}));

// Helper: 将全局变量转换为 Record<string, string>
export function getGlobalVariablesMap(): Record<string, string> {
  const vars = useGlobalVariableStore.getState().globalVariables;
  const map: Record<string, string> = {};
  for (const v of vars) {
    map[v.key] = v.value;
  }
  return map;
}

export default useGlobalVariableStore;
