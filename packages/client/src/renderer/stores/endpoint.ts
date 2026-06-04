/**
 * Endpoint store - Manages API endpoint state
 */
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { IApiEndpoint, IApiGroup } from '@apis/shared';

interface EndpointState {
  groups: IApiGroup[];
  endpoints: IApiEndpoint[];
  selectedEndpointId: string | null;
  expandedGroupIds: string[];

  setGroups: (groups: IApiGroup[]) => void;
  setEndpoints: (endpoints: IApiEndpoint[]) => void;
  selectEndpoint: (id: string | null) => void;
  toggleGroupExpand: (groupId: string) => void;
  addEndpoint: (endpoint: IApiEndpoint) => void;
  updateEndpoint: (id: string, data: Partial<IApiEndpoint>) => void;
  removeEndpoint: (id: string) => void;
}

export const useEndpointStore = create<EndpointState>()(
  immer((set) => ({
    groups: [],
    endpoints: [],
    selectedEndpointId: null,
    expandedGroupIds: [],

    setGroups: (groups) =>
      set((state) => {
        state.groups = groups;
      }),

    setEndpoints: (endpoints) =>
      set((state) => {
        state.endpoints = endpoints;
      }),

    selectEndpoint: (id) =>
      set((state) => {
        state.selectedEndpointId = id;
      }),

    toggleGroupExpand: (groupId) =>
      set((state) => {
        const idx = state.expandedGroupIds.indexOf(groupId);
        if (idx >= 0) {
          state.expandedGroupIds.splice(idx, 1);
        } else {
          state.expandedGroupIds.push(groupId);
        }
      }),

    addEndpoint: (endpoint) =>
      set((state) => {
        state.endpoints.push(endpoint);
      }),

    updateEndpoint: (id, data) =>
      set((state) => {
        const idx = state.endpoints.findIndex((e) => e._id === id);
        if (idx >= 0) {
          Object.assign(state.endpoints[idx], data);
        }
      }),

    removeEndpoint: (id) =>
      set((state) => {
        state.endpoints = state.endpoints.filter((e) => e._id !== id);
        if (state.selectedEndpointId === id) {
          state.selectedEndpointId = null;
        }
      }),
  })),
);
