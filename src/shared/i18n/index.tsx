import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';
import { getCalendars, getLocales } from 'expo-localization';
import { en, type Catalog, type MessageKey } from './en';
import { tr } from './tr';
import { trTimeSuffix } from './trSuffix';

export type Locale = 'tr' | 'en';
export type { MessageKey } from './en';
export type Params = Record<string, string | number>;

export type Segment = { kind: 'text'; text: string } | { kind: 'slot'; name: string };

const catalogs: Record<Locale, Catalog> = { en, tr };

/** Turkish device → Turkish, anything else → English (FR-027). */
export function detectLocale(languageCode: string | null | undefined): Locale {
  return languageCode?.toLowerCase().startsWith('tr') ? 'tr' : 'en';
}

export function interpolate(template: string, params: Params = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

/** Splits a template into plain text and [[slot]] segments, filling {placeholders}. */
export function parseSentence(template: string, params: Params = {}): Segment[] {
  const filled = interpolate(template, params);
  const segments: Segment[] = [];
  const pattern = /\[\[(\w+)\]\]/g;
  let last = 0;
  for (const match of filled.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) segments.push({ kind: 'text', text: filled.slice(last, index) });
    segments.push({ kind: 'slot', name: match[1] });
    last = index + match[0].length;
  }
  if (last < filled.length) segments.push({ kind: 'text', text: filled.slice(last) });
  return segments;
}

export function translate(locale: Locale, key: MessageKey, params?: Params): string {
  return interpolate(catalogs[locale][key], params);
}

export function formatClock(
  locale: Locale,
  hour: number,
  minute: number,
  uses24h: boolean,
): string {
  const mm = String(minute).padStart(2, '0');
  if (uses24h) return `${String(hour).padStart(2, '0')}:${mm}`;
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const period = translate(locale, hour < 12 ? 'time.am' : 'time.pm');
  return `${h12}:${mm} ${period}`;
}

export interface I18n {
  locale: Locale;
  uses24h: boolean;
  t: (key: MessageKey, params?: Params) => string;
  sentence: (key: MessageKey, params?: Params) => Segment[];
  formatTime: (hour: number, minute: number) => string;
  /** Params a time slot needs: the formatted time and, in Turkish, its suffix. */
  timeParams: (hour: number, minute: number) => Params;
}

function readDevice(): { locale: Locale; uses24h: boolean } {
  const locale = detectLocale(getLocales()[0]?.languageCode);
  const uses24h = getCalendars()[0]?.uses24hourClock ?? true;
  return { locale, uses24h };
}

export function createI18n(locale: Locale, uses24h: boolean): I18n {
  return {
    locale,
    uses24h,
    t: (key, params) => translate(locale, key, params),
    sentence: (key, params) => parseSentence(catalogs[locale][key], params),
    formatTime: (hour, minute) => formatClock(locale, hour, minute, uses24h),
    timeParams: (hour, minute) => ({
      timeSuffix: locale === 'tr' ? trTimeSuffix(hour, minute, uses24h) : '',
    }),
  };
}

const I18nContext = createContext<I18n | null>(null);

/** Re-reads the device language and clock format whenever the app returns to the foreground. */
export function I18nProvider({ children }: { children: ReactNode }) {
  const [device, setDevice] = useState(readDevice);
  const refresh = useCallback(() => {
    const next = readDevice();
    setDevice((prev) =>
      prev.locale === next.locale && prev.uses24h === next.uses24h ? prev : next,
    );
  }, []);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);
  const value = useMemo(() => createI18n(device.locale, device.uses24h), [device]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const i18n = useContext(I18nContext);
  if (!i18n) {
    throw new Error('useI18n must be used inside I18nProvider');
  }
  return i18n;
}
