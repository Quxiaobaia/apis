/**
 * Menu store - Current selected menu item key
 */
import { create } from 'zustand';

interface MenuState {
  curKey: string;
  changeMenuItem: (key: string) => void;
}

export const useMenuStore = create<MenuState>()((set) => ({
  curKey: '',
  changeMenuItem: (key) => set({ curKey: key }),
}));
