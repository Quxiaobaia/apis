/**
 * Team store - YApi style team state management
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ITeam } from '../../services/team';

interface TeamState {
  myTeams: ITeam[];
  currentTeamId: string | null;
  loading: boolean;
  setMyTeams: (teams: ITeam[]) => void;
  setCurrentTeamId: (teamId: string | null) => void;
  setLoading: (loading: boolean) => void;
  loadMyTeams: () => Promise<void>;
}

export const useTeamStore = create<TeamState>()(
  persist(
    (set, get) => ({
      myTeams: [],
      currentTeamId: null,
      loading: false,
      setMyTeams: (teams) => set({ myTeams: teams }),
      setCurrentTeamId: (teamId) => set({ currentTeamId: teamId }),
      setLoading: (loading) => set({ loading }),
      loadMyTeams: async () => {
        set({ loading: true });
        try {
          const { teamApi } = await import('../../services/team');
          const res = await teamApi.getMyTeams();
          set({ myTeams: res.data || [], loading: false });
        } catch {
          set({ loading: false });
        }
      },
    }),
    {
      name: 'team-storage',
      partialize: (state) => ({
        currentTeamId: state.currentTeamId,
      }),
    }
  )
);
