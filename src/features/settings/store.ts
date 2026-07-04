/**
 * Ayarlar Store — Ses seçimi ve PIN yönetimi.
 *
 * Ses seçimi: AsyncStorage'da saklanır.
 * PIN: expo-secure-store'da hash'lenerek saklanır.
 */
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PIN_STORAGE_KEY = 'librewake-emergency-pin';
const DEFAULT_SOUND = 'alarm_default.wav';

interface SettingsState {
  selectedSound: string;
  hasPin: boolean;
  setSelectedSound: (sound: string) => void;
  savePin: (pinHash: string) => Promise<void>;
  clearPin: () => Promise<void>;
  loadPinStatus: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      selectedSound: DEFAULT_SOUND,
      hasPin: false,

      setSelectedSound: (sound: string) => {
        set({ selectedSound: sound });
      },

      savePin: async (pinHash: string) => {
        await SecureStore.setItemAsync(PIN_STORAGE_KEY, pinHash);
        set({ hasPin: true });
      },

      clearPin: async () => {
        await SecureStore.deleteItemAsync(PIN_STORAGE_KEY);
        set({ hasPin: false });
      },

      loadPinStatus: async () => {
        try {
          const stored = await SecureStore.getItemAsync(PIN_STORAGE_KEY);
          set({ hasPin: !!stored });
        } catch {
          set({ hasPin: false });
        }
      },
    }),
    {
      name: 'librewake-settings',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        selectedSound: state.selectedSound,
      }),
    },
  ),
);

/**
 * Secure Store'dan PIN hash'ini okur.
 */
export async function getStoredPinHash(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(PIN_STORAGE_KEY);
  } catch {
    return null;
  }
}
