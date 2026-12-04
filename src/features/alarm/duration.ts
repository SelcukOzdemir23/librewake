import type { I18n } from '@/src/shared/i18n';

/**
 * "7 saat 20 dakika" / "7 h 20 min". Partial minutes round up. From one day on, the
 * precision drops to days and hours ("4 gün 7 saat"), since minutes no longer matter.
 */
export function formatDuration(i18n: I18n, ms: number): string {
  const total = Math.max(1, Math.ceil(ms / 60_000));
  if (total >= 24 * 60) {
    const d = Math.floor(total / (24 * 60));
    const hours = Math.floor((total % (24 * 60)) / 60);
    return hours > 0 ? i18n.t('duration.dh', { d, h: hours }) : i18n.t('duration.d', { d });
  }
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h > 0 && m > 0) return i18n.t('duration.hm', { h, m });
  if (h > 0) return i18n.t('duration.h', { h });
  return i18n.t('duration.m', { m });
}
