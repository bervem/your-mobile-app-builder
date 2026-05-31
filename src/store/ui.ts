import { create } from 'zustand';

interface UiState {
  feedMuted: boolean;
  setFeedMuted: (m: boolean) => void;
  feedTab: 'foryou' | 'following' | 'trending';
  setFeedTab: (t: 'foryou' | 'following' | 'trending') => void;
}

export const useUiStore = create<UiState>((set) => ({
  feedMuted: true,
  setFeedMuted: (m) => set({ feedMuted: m }),
  feedTab: 'foryou',
  setFeedTab: (t) => set({ feedTab: t }),
}));