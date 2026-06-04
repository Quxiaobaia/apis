/**
 * Project store - Manages project state
 */
import { create } from 'zustand';
import type { IProject } from '@apis/shared';

interface ProjectState {
  currentProject: IProject | null;
  projectList: IProject[];
  setCurrentProject: (project: IProject | null) => void;
  setProjectList: (projects: IProject[]) => void;
  updateProjectInList: (project: IProject) => void;
  removeProjectFromList: (projectId: string) => void;
}

export const useProjectStore = create<ProjectState>()((set) => ({
  currentProject: null,
  projectList: [],

  setCurrentProject: (project) => set({ currentProject: project }),

  setProjectList: (projects) => set({ projectList: projects }),

  updateProjectInList: (project) =>
    set((state) => ({
      projectList: state.projectList.map((p) =>
        p._id === project._id ? project : p,
      ),
      currentProject:
        state.currentProject?._id === project._id ? project : state.currentProject,
    })),

  removeProjectFromList: (projectId) =>
    set((state) => ({
      projectList: state.projectList.filter((p) => p._id !== projectId),
      currentProject:
        state.currentProject?._id === projectId ? null : state.currentProject,
    })),
}));
