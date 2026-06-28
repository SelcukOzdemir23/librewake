import type { ComponentType } from 'react';

/**
 * Mission component prop tipleri
 */
export interface MissionSettingsProps {
  onSettingsChange: (settings: Record<string, unknown>) => void;
  initialSettings?: Record<string, unknown>;
}

export interface MissionRingProps {
  onComplete: () => void;
  onError: (message: string) => void;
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
  SettingsComponent?: ComponentType<MissionSettingsProps>;
  /** Mission çalma anı bileşeni */
  RingComponent: ComponentType<MissionRingProps>;
  /** Mission'ın kullanıcı tarafından tamamlanıp tamamlanmadığı */
  validate: () => Promise<boolean>;
  /** Mission'ı sıfırlama (yeniden başlatma) */
  reset: () => void;
}
