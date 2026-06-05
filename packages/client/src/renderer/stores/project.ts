/**
 * Project store - Project list, current project, member/env/token management
 */
import { create } from 'zustand';
import { projectApi } from '../services/project';
import type { YApiProject } from '@apis/shared';

interface ProjectEnv {
  name: string;
  domain: string;
  header: unknown[];
  global: unknown[];
}

interface ProjectState {
  projectList: YApiProject[];
  currProject: YApiProject | null;
  token: string | null;
  projectEnv: ProjectEnv[];
  tableLoading: boolean;

  fetchProjectList: (groupId: number, page?: number) => Promise<void>;
  getProject: (id: number) => Promise<void>;
  addProject: (data: {
    name: string;
    basepath: string;
    group_id: number;
    icon?: string;
    color?: string;
    project_type?: string;
    desc?: string;
    tag?: unknown[];
  }) => Promise<void>;
  updateProject: (data: {
    id: number;
    name?: string;
    basepath?: string;
    desc?: string;
    icon?: string;
    color?: string;
    switch_notice?: boolean;
    tag?: unknown[];
  }) => Promise<void>;
  delProject: (id: number) => Promise<void>;
  getMemberList: (id: number) => Promise<void>;
  addMember: (param: {
    id: number;
    member_uids: number[];
    role?: string;
  }) => Promise<void>;
  delMember: (param: { id: number; member_uid: number }) => Promise<void>;
  changeMemberRole: (param: {
    id: number;
    member_uid: number;
    role: string;
  }) => Promise<void>;
  getEnv: (projectId: number) => Promise<void>;
  updateEnv: (data: { id: number; env: ProjectEnv[] }) => Promise<void>;
  getToken: (projectId: number) => Promise<void>;
  updateToken: (projectId: number) => Promise<void>;
}

export const useProjectStore = create<ProjectState>()((set, get) => ({
  projectList: [],
  currProject: null,
  token: null,
  projectEnv: [],
  tableLoading: false,

  fetchProjectList: async (groupId, page = 1) => {
    set({ tableLoading: true });
    const res = await projectApi.getList(groupId, page);
    set({ projectList: res.data?.list || [], tableLoading: false });
  },

  getProject: async (id) => {
    const res = await projectApi.get(id);
    set({ currProject: res.data || null });
  },

  addProject: async (data) => {
    await projectApi.add(data);
  },

  updateProject: async (data) => {
    await projectApi.update(data);
    get().getProject(data.id);
  },

  delProject: async (id) => {
    await projectApi.delete(id);
  },

  getMemberList: async (id) => {
    // Member list is returned as part of getProject
    get().getProject(id);
  },

  addMember: async (param) => {
    await projectApi.addMember(param);
  },

  delMember: async (param) => {
    await projectApi.delMember(param);
  },

  changeMemberRole: async (param) => {
    await projectApi.changeMemberRole(param);
  },

  getEnv: async (projectId) => {
    const res = await projectApi.getEnv(projectId);
    set({ projectEnv: res.data || [] });
  },

  updateEnv: async (data) => {
    await projectApi.updateEnv(data);
    get().getEnv(data.id);
  },

  getToken: async (projectId) => {
    const res = await projectApi.getToken(projectId);
    set({ token: (res.data as unknown as string) || '' });
  },

  updateToken: async (projectId) => {
    await projectApi.updateToken(projectId);
    get().getToken(projectId);
  },
}));
