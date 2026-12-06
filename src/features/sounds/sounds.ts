import { useCallback, useEffect, useState } from 'react';
import {
  AlarmCore,
  BUNDLED_SOUNDS,
  OWN_SOUND_PREFIX,
  type BundledSound,
  type OwnSound,
} from '@/modules/alarm-core';
import type { I18n } from '@/src/shared/i18n';

export function isBundled(sound: string): sound is BundledSound {
  return (BUNDLED_SOUNDS as readonly string[]).includes(sound);
}

export function ownSoundId(sound: string): string | null {
  return sound.startsWith(OWN_SOUND_PREFIX) ? sound.slice(OWN_SOUND_PREFIX.length) : null;
}

/** The sound's name in words; a missing own sound reads as Classic (it plays Classic). */
export function soundName(i18n: I18n, sound: string, own: readonly OwnSound[]): string {
  if (isBundled(sound)) return i18n.t(`sound.${sound}`);
  const id = ownSoundId(sound);
  return own.find((s) => s.id === id)?.name ?? i18n.t('sound.classic');
}

/** The editor slot: "Çan" or "Çan, titreşimsiz". */
export function describeSoundSlot(
  i18n: I18n,
  sound: string,
  vibrate: boolean,
  own: readonly OwnSound[],
): string {
  const name = soundName(i18n, sound, own);
  return vibrate ? name : i18n.t('editor.sound.vibrateOff', { sound: name });
}

/** The user's own sounds, read from the native library; reload after a change. */
export function useOwnSounds(): [OwnSound[], () => void] {
  const [list, setList] = useState<OwnSound[]>([]);
  const reload = useCallback(() => {
    AlarmCore.listOwnSounds()
      .then(setList)
      .catch(() => {
        // Unknown list: own sounds show by the Classic name until the next read.
        setList([]);
      });
  }, []);
  useEffect(reload, [reload]);
  return [list, reload];
}
