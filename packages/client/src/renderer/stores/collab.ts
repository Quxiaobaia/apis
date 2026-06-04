/**
 * Collaboration store - Manages real-time collaboration state
 */
import { create } from 'zustand';

interface OnlineUser {
  userId: string;
  username: string;
  socketId: string;
}

interface CollabState {
  onlineUsers: OnlineUser[];
  lockedFields: Map<string, { userId: string; username: string }>;
  setOnlineUsers: (users: OnlineUser[]) => void;
  addOnlineUser: (user: OnlineUser) => void;
  removeOnlineUser: (userId: string) => void;
  lockField: (fieldPath: string, userId: string, username: string) => void;
  unlockField: (fieldPath: string) => void;
}

export const useCollabStore = create<CollabState>()((set) => ({
  onlineUsers: [],
  lockedFields: new Map(),

  setOnlineUsers: (users) => set({ onlineUsers: users }),

  addOnlineUser: (user) =>
    set((state) => ({
      onlineUsers: [...state.onlineUsers.filter((u) => u.userId !== user.userId), user],
    })),

  removeOnlineUser: (userId) =>
    set((state) => ({
      onlineUsers: state.onlineUsers.filter((u) => u.userId !== userId),
    })),

  lockField: (fieldPath, userId, username) =>
    set((state) => {
      const newLocked = new Map(state.lockedFields);
      newLocked.set(fieldPath, { userId, username });
      return { lockedFields: newLocked };
    }),

  unlockField: (fieldPath) =>
    set((state) => {
      const newLocked = new Map(state.lockedFields);
      newLocked.delete(fieldPath);
      return { lockedFields: newLocked };
    }),
}));
