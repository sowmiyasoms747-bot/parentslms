import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UiState {
  sidebarCollapsed: boolean;
  lastStudentId: string | null;
  demoPanelOpen: boolean;
  toggleSidebar: () => void;
  setLastStudent: (id: string | null) => void;
  setDemoPanel: (open: boolean) => void;
}

export const useUi = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      lastStudentId: null,
      demoPanelOpen: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setLastStudent: (id) => set({ lastStudentId: id }),
      setDemoPanel: (open) => set({ demoPanelOpen: open }),
    }),
    { name: 'als-parent-ui' },
  ),
);

/** Bumped after every mutation so mounted queries refetch. Not persisted. */
interface DataState {
  version: number;
  invalidate: () => void;
}
export const useData = create<DataState>()((set) => ({
  version: 0,
  invalidate: () => set((s) => ({ version: s.version + 1 })),
}));
export const invalidate = () => useData.getState().invalidate();
