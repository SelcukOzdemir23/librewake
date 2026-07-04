/**
 * Ayarlar Store — Ses seçimi ve PIN yönetimi.
 *
 * Ses seçimi: expo-secure-store'da saklanır (PRD US-4.1).
 * PIN: expo-secure-store'da hash'lenerek saklanır.
 */
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

const PIN_KEY = 'librewake-emergency-pin';
const SOUND_KEY = 'librewake-selected-sound';
const DEFAULT_SOUND = 'alarm_default.wav';

interface SettingsState {
  selectedSound: string;
  hasPin: boolean;
  loaded: boolean;
  loadSettings: () => Promise<void>;
  setSelectedSound: (sound: string) => Promise<void>;
  savePin: (pinHash: string) => Promise<void>;
  clearPin: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>()((set) => ({
  selectedSound: DEFAULT_SOUND,
  hasPin: false,
  loaded: false,

  loadSettings: async () => {
    try {
      const [sound, pinHash] = await Promise.all([
        SecureStore.getItemAsync(SOUND_KEY),
        SecureStore.getItemAsync(PIN_KEY),
      ]);
      set({
        selectedSound: sound ?? DEFAULT_SOUND,
        hasPin: !!pinHash,
        loaded: true,
      });
    } catch {
      set({ loaded: true });
    }
  },

  setSelectedSound: async (sound: string) => {
    try {
      await SecureStore.setItemAsync(SOUND_KEY, sound);
    } catch {
      console.warn('Failed to save sound preference to SecureStore');
    }
    set({ selectedSound: sound });
  },

  savePin: async (pinHash: string) => {
    try {
      await SecureStore.setItemAsync(PIN_KEY, pinHash);
    } catch {
      console.warn('Failed to save PIN to SecureStore');
    }
    set({ hasPin: true });
  },

  clearPin: async () => {
    try {
      await SecureStore.deleteItemAsync(PIN_KEY);
    } catch {
      console.warn('Failed to clear PIN from SecureStore');
    }
    set({ hasPin: false });
  },
}));

/**
 * Secure Store'dan PIN hash'ini okur (ring ekranı için).
 */
export async function getStoredPinHash(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(PIN_KEY);
  } catch {
    return null;
  }
}
