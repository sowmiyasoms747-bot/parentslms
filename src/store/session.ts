import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Parent } from '@/types';

interface SessionState {
  token: string | null;
  parent: Parent | null;
  signIn: (token: string, parent: Parent) => void;
  setParent: (parent: Parent) => void;
  signOut: () => void;
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      token: null,
      parent: null,
      signIn: (token, parent) => set({ token, parent }),
      setParent: (parent) => set({ parent }),
      signOut: () => set({ token: null, parent: null }),
    }),
    { name: 'als-parent-session' },
  ),
);
