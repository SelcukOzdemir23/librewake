import type { Mission } from './types';

/**
 * MissionRegistry — Plug-in mimarisinin kayıt merkezi.
 * Her mission modülü başlatıldığında kendini buraya kaydeder.
 * Alarm kurulum ekranı ve ring ekranı, mission'ları buradan alır.
 */
class MissionRegistry {
  private missions = new Map<string, Mission>();

  /** Bir mission'ı kaydeder. Aynı id ile tekrar kaydedilemez. */
  register(mission: Mission): void {
    if (this.missions.has(mission.id)) {
      console.warn(`Mission "${mission.id}" zaten kayıtlı, atlanıyor.`);
      return;
    }
    this.missions.set(mission.id, mission);
  }

  /** ID'ye göre mission getirir. */
  get(id: string): Mission | undefined {
    return this.missions.get(id);
  }

  /** Tüm kayıtlı mission'ları döndürür. */
  getAll(): Mission[] {
    return Array.from(this.missions.values());
  }

  /** Kayıtlı mission sayısı */
  get size(): number {
    return this.missions.size;
  }
}

/** Tekil (singleton) örnek */
export const missionRegistry = new MissionRegistry();
