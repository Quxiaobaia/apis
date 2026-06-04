/**
 * Editor store - Manages schema editor state with undo/redo
 */
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { IParamSchema } from '@apis/shared';

interface EditorHistoryEntry {
  timestamp: number;
  params: IParamSchema[];
}

interface EditorState {
  // Current editing state
  params: IParamSchema[];
  activeFieldIndex: number | null;

  // Undo/Redo
  history: EditorHistoryEntry[];
  historyIndex: number;

  // Actions
  setParams: (params: IParamSchema[]) => void;
  addField: (field: IParamSchema, parentIndex?: number) => void;
  updateField: (index: number, field: Partial<IParamSchema>) => void;
  removeField: (index: number) => void;
  moveField: (fromIndex: number, toIndex: number) => void;
  setActiveField: (index: number | null) => void;
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
}

const MAX_HISTORY = 50;

export const useEditorStore = create<EditorState>()(
  immer((set, get) => ({
    params: [],
    activeFieldIndex: null,
    history: [],
    historyIndex: -1,

    setParams: (params) =>
      set((state) => {
        state.params = params;
        pushHistory(state, params);
      }),

    addField: (field, parentIndex) =>
      set((state) => {
        if (parentIndex !== undefined) {
          // Add as child
          state.params[parentIndex].children?.push(field);
        } else {
          state.params.push(field);
        }
        pushHistory(state, state.params);
      }),

    updateField: (index, field) =>
      set((state) => {
        Object.assign(state.params[index], field);
        pushHistory(state, state.params);
      }),

    removeField: (index) =>
      set((state) => {
        state.params.splice(index, 1);
        if (state.activeFieldIndex === index) {
          state.activeFieldIndex = null;
        }
        pushHistory(state, state.params);
      }),

    moveField: (fromIndex, toIndex) =>
      set((state) => {
        const [moved] = state.params.splice(fromIndex, 1);
        state.params.splice(toIndex, 0, moved);
        pushHistory(state, state.params);
      }),

    setActiveField: (index) =>
      set((state) => {
        state.activeFieldIndex = index;
      }),

    undo: () =>
      set((state) => {
        if (state.historyIndex > 0) {
          state.historyIndex -= 1;
          state.params = [...state.history[state.historyIndex].params];
        }
      }),

    redo: () =>
      set((state) => {
        if (state.historyIndex < state.history.length - 1) {
          state.historyIndex += 1;
          state.params = [...state.history[state.historyIndex].params];
        }
      }),

    canUndo: () => get().historyIndex > 0,
    canRedo: () => get().historyIndex < get().history.length - 1,
  })),
);

function pushHistory(state: EditorState, params: IParamSchema[]) {
  // Trim future history if we're not at the end
  if (state.historyIndex < state.history.length - 1) {
    state.history = state.history.slice(0, state.historyIndex + 1);
  }

  state.history.push({
    timestamp: Date.now(),
    params: JSON.parse(JSON.stringify(params)),
  });

  // Limit history size
  if (state.history.length > MAX_HISTORY) {
    state.history.shift();
  }

  state.historyIndex = state.history.length - 1;
}
