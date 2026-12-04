import { create } from 'zustand';

/** One-shot confirmation shown on home after saving ("It rings in 7 h 20 min", FR-005). */
interface FlashState {
  savedNextTriggerAt: number | null;
  showSaved: (nextTriggerAt: number) => void;
  clear: () => void;
}

export const useFlash = create<FlashState>((set) => ({
  savedNextTriggerAt: null,
  showSaved: (nextTriggerAt) => set({ savedNextTriggerAt: nextTriggerAt }),
  clear: () => set({ savedNextTriggerAt: null }),
}));
