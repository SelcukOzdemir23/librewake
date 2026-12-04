import type { Alarm, IsoWeekday } from '@/modules/alarm-core';
import type { I18n, MessageKey } from '@/src/shared/i18n';

export const ALL_DAYS: IsoWeekday[] = [1, 2, 3, 4, 5, 6, 7];
export const WEEKDAYS: IsoWeekday[] = [1, 2, 3, 4, 5];
export const WEEKEND: IsoWeekday[] = [6, 7];

export type DayPreset = 'once' | 'weekdays' | 'weekend' | 'everyday' | 'custom';

const same = (a: readonly number[], b: readonly number[]) =>
  a.length === b.length && a.every((v, i) => v === b[i]);

export function dayPreset(days: readonly IsoWeekday[]): DayPreset {
  const sorted = [...days].sort();
  if (sorted.length === 0) return 'once';
  if (same(sorted, ALL_DAYS)) return 'everyday';
  if (same(sorted, WEEKDAYS)) return 'weekdays';
  if (same(sorted, WEEKEND)) return 'weekend';
  return 'custom';
}

/** Repeat pattern in words: "Hafta içi", "on Mon, Wed". */
export function describeDays(i18n: I18n, days: readonly IsoWeekday[]): string {
  const preset = dayPreset(days);
  if (preset !== 'custom') return i18n.t(`editor.days.${preset}` as MessageKey);
  const names = [...days]
    .sort()
    .map((d) => i18n.t(`day.short.${d}` as MessageKey))
    .join(', ');
  return i18n.t('editor.days.custom', { days: names });
}

export function describeSnooze(i18n: I18n, minutes: Alarm['snoozeMinutes']): string {
  return minutes == null ? i18n.t('editor.snooze.off') : i18n.t('editor.snooze.on', { minutes });
}

/** A day name, capitalized for the start of a sentence ("Monday", "Pazartesi"). */
export function weekdayName(i18n: I18n, date: Date): string {
  const iso = date.getDay() === 0 ? 7 : date.getDay();
  return i18n.t(`day.long.${iso}` as MessageKey);
}
