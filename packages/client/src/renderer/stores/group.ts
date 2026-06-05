/**
 * Group store - Group list, current group, member management
 */
import { create } from 'zustand';
import { groupApi } from '../services/group';
import type { YApiGroup, YApiGroupMember, YApiCustomField } from '@apis/shared';

interface GroupState {
  groupList: YApiGroup[];
  currGroup: YApiGroup | null;
  field: YApiCustomField | null;
  member: YApiGroupMember[];
  role: string;

  fetchGroupList: () => Promise<void>;
  setCurrGroup: (group: YApiGroup) => void;
  fetchGroupMsg: (id: number) => Promise<void>;
  fetchGroupMemberList: (id: number) => Promise<void>;
  addMember: (param: { id: number; member_uids: number[]; role?: string }) => Promise<void>;
  delMember: (param: { id: number; member_uid: number }) => Promise<void>;
  changeMemberRole: (param: { id: number; member_uid: number; role: string }) => Promise<void>;
  changeGroupMsg: (param: {
    id: number;
    group_name?: string;
    group_desc?: string;
  }) => Promise<void>;
  deleteGroup: (id: number) => Promise<void>;
}

export const useGroupStore = create<GroupState>()((set, get) => ({
  groupList: [],
  currGroup: null,
  field: null,
  member: [],
  role: '',

  fetchGroupList: async () => {
    const res = await groupApi.getList();
    set({ groupList: res.data || [] });
  },

  setCurrGroup: (group) => set({ currGroup: group }),

  fetchGroupMsg: async (id) => {
    const res = await groupApi.get(id);
    set({
      currGroup: res.data || null,
      field: res.data?.custom_field1 || null,
      role: '', // YApi backend will return current user's role
    });
  },

  fetchGroupMemberList: async (id) => {
    const res = await groupApi.getMemberList(id);
    set({ member: res.data || [] });
  },

  addMember: async (param) => {
    await groupApi.addMember(param);
    get().fetchGroupMemberList(param.id);
  },

  delMember: async (param) => {
    await groupApi.delMember(param);
    get().fetchGroupMemberList(param.id);
  },

  changeMemberRole: async (param) => {
    await groupApi.changeMemberRole(param);
    get().fetchGroupMemberList(param.id);
  },

  changeGroupMsg: async (param) => {
    await groupApi.update(param);
    get().fetchGroupMsg(param.id);
  },

  deleteGroup: async (id) => {
    await groupApi.delete(id);
    set((s) => ({ groupList: s.groupList.filter((g) => g._id !== id) }));
  },
}));
