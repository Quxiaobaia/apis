/**
 * Interface Collection store - Test collections and cases
 */
import { create } from 'zustand';
import { interfaceColApi } from '../services/interfaceCol';
import type { YApiInterfaceCol, YApiInterfaceCase } from '@apis/shared';

interface InterfaceColState {
  interfaceColList: YApiInterfaceCol[];
  isShowCol: boolean;
  currColId: number;
  currCaseId: number;
  currCase: YApiInterfaceCase | null;
  currCaseList: YApiInterfaceCase[];
  variableParamsList: unknown[];
  envList: unknown[];

  fetchInterfaceColList: (projectId: number) => Promise<void>;
  fetchCaseData: (caseId: number) => Promise<void>;
  fetchCaseList: (colId: number) => Promise<void>;
  fetchCaseEnvList: (colId: number) => Promise<void>;
  fetchVariableParamsList: (colId: number) => Promise<void>;
  setColData: (data: Partial<InterfaceColState>) => void;
}

export const useInterfaceColStore = create<InterfaceColState>()((set, get) => ({
  interfaceColList: [],
  isShowCol: false,
  currColId: 0,
  currCaseId: 0,
  currCase: null,
  currCaseList: [],
  variableParamsList: [],
  envList: [],

  fetchInterfaceColList: async (projectId) => {
    const res = await interfaceColApi.getList(projectId);
    set({ interfaceColList: res.data || [] });
  },

  fetchCaseData: async (caseId) => {
    const res = await interfaceColApi.getCase(caseId);
    set({ currCase: res.data || null, currCaseId: caseId });
  },

  fetchCaseList: async (colId) => {
    const res = await interfaceColApi.getCaseList(colId);
    set({ currCaseList: res.data || [], currColId: colId });
  },

  fetchCaseEnvList: async (colId) => {
    const res = await interfaceColApi.getCaseEnvList(colId);
    set({ envList: res.data || [] });
  },

  fetchVariableParamsList: async (colId) => {
    const res = await interfaceColApi.getCaseListByVarParams(colId);
    set({ variableParamsList: res.data || [] });
  },

  setColData: (data) => set(data),
}));
