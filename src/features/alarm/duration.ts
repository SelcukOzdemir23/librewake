import type { I18n } from '@/src/shared/i18n';

/** "7 saat 20 dakika" / "7 h 20 min". Partial minutes round up. */
export function formatDuration(i18n: I18n, ms: number): string {
  const total = Math.max(1, Math.ceil(ms / 60_000));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h > 0 && m > 0) return i18n.t('duration.hm', { h, m });
  if (h > 0) return i18n.t('duration.h', { h });
  return i18n.t('duration.m', { m });
}
