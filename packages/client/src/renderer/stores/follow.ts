/**
 * Follow store - Followed projects
 */
import { create } from 'zustand';
import { followApi } from '../services/follow';
import type { YApiFollow } from '@apis/shared';

interface FollowState {
  data: YApiFollow[];

  getFollowList: () => Promise<void>;
  addFollow: (param: { projectid: number; projectname: string; icon?: string; color?: string }) => Promise<void>;
  delFollow: (id: number) => Promise<void>;
}

export const useFollowStore = create<FollowState>()((set, get) => ({
  data: [],

  getFollowList: async () => {
    const res = await followApi.getList();
    set({ data: res.data || [] });
  },

  addFollow: async (param) => {
    await followApi.add(param);
    get().getFollowList();
  },

  delFollow: async (id) => {
    await followApi.del({ projectid: id });
    set((s) => ({ data: s.data.filter((f) => f.projectid !== id) }));
  },
}));
