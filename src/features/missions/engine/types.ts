import type { ComponentType } from 'react';

/**
 * Görev zorluk seviyesi
 */
export type Difficulty = 'easy' | 'medium' | 'hard';

/**
 * Mission yapılandırması (her alarm için store'da saklanır)
 */
export interface MissionConfig {
  difficulty: Difficulty;
  [key: string]: unknown;
}

/**
 * Mission ayar component prop tipleri
 */
export interface MissionSettingsProps {
  config: MissionConfig;
  onConfigChange: (config: MissionConfig) => void;
}

/**
 * Mission ring (çalma anı) component prop tipleri
 */
export interface MissionRingProps {
  config: MissionConfig;
  onComplete: () => void;
  onSnooze: () => void;
}

/**
 * Mission interface — Plug-in mimarisinin temelidir.
 * Bu interface'i implemente eden her modül, Mission Picker'da
 * otomatik olarak listelenir.
 */
export interface Mission {
  /** Benzersiz tanımlayıcı (örn: 'math', 'photo', 'step') */
  id: string;
  /** Kullanıcıya görünen ad (örn: 'Matematik') */
  title: string;
  /** Kısa açıklama (örn: '3 soru çöz') */
  description: string;
  /** Mission ayarlarını render eden bileşen (alarm kurulumunda) */
  SettingsComponent: ComponentType<MissionSettingsProps>;
  /** Mission çalma anı bileşeni */
  RingComponent: ComponentType<MissionRingProps>;
}
