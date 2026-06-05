/**
 * Interface store - Interface CRUD, list menu, category management
 */
import { create } from 'zustand';
import { interfaceApi } from '../services/interface';
import type { YApiInterface, YApiInterfaceCat } from '@apis/shared';

interface InterfaceState {
  curdata: YApiInterface | Record<string, never>;
  list: YApiInterfaceCat[];
  editStatus: boolean;
  totalTableList: YApiInterface[];
  catTableList: YApiInterface[];
  count: number;
  totalCount: number;

  initInterface: () => void;
  fetchInterfaceData: (id: number) => Promise<void>;
  fetchInterfaceListMenu: (projectId: number) => Promise<void>;
  fetchInterfaceList: (params: {
    project_id: number;
    catid?: string | number;
    page?: number;
    limit?: number;
    status?: string;
    tag?: string;
  }) => Promise<void>;
  fetchInterfaceCatList: (params: {
    project_id: number;
    catid: number | string;
    page?: number;
    limit?: number;
  }) => Promise<void>;
  deleteInterfaceData: (id: number) => Promise<void>;
  deleteInterfaceCatData: (catid: number) => Promise<void>;
  updateInterfaceData: (data: Partial<YApiInterface>) => void;
  changeEditStatus: (status: boolean) => void;
  saveImportData: (data: Parameters<typeof interfaceApi.save>[0]) => Promise<void>;
}

export const useInterfaceStore = create<InterfaceState>()((set) => ({
  curdata: {},
  list: [],
  editStatus: false,
  totalTableList: [],
  catTableList: [],
  count: 0,
  totalCount: 0,

  initInterface: () =>
    set({
      curdata: {},
      editStatus: false,
    }),

  fetchInterfaceData: async (id) => {
    const res = await interfaceApi.get(id);
    set({ curdata: res.data || {} });
  },

  fetchInterfaceListMenu: async (projectId) => {
    const res = await interfaceApi.getListMenu(projectId);
    set({ list: res.data || [] });
  },

  fetchInterfaceList: async (params) => {
    const res = await interfaceApi.getList(params);
    set({
      totalTableList: res.data?.list || [],
      totalCount: res.data?.total || 0,
    });
  },

  fetchInterfaceCatList: async (params) => {
    const res = await interfaceApi.getListCat(params.project_id, params.catid);
    set({
      catTableList: res.data?.list || [],
      count: res.data?.count || 0,
    });
  },

  deleteInterfaceData: async (id) => {
    await interfaceApi.delete(id);
  },

  deleteInterfaceCatData: async (catid) => {
    await interfaceApi.deleteCat(catid);
  },

  updateInterfaceData: (data) =>
    set((s) => ({
      curdata: { ...s.curdata, ...data },
    })),

  changeEditStatus: (status) => set({ editStatus: status }),

  saveImportData: async (data) => {
    await interfaceApi.save(data);
  },
}));
