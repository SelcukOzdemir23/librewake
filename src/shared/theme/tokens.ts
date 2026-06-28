/**
 * LibreWake Design Tokens
 *
 * Bu dosya DESIGN.md front-matter'ındaki YAML token'larının
 * TypeScript karşılığıdır. Tüm renk, tipografi, spacing ve
 * radius değerleri buradan alınmalıdır.
 *
 * Kullanım: `import { colors } from '@/shared/theme/tokens'`
 * Inline style veya rastgele değerler yasaktır.
 */

/* ── Renkler ───────────────────────────────────────────── */
export const colors = {
  ink: '#131316',
  inkSoft: '#191920',
  surface: '#1C1C22',
  surfaceElevated: '#25252D',
  textPrimary: '#F2F0EC',
  textSecondary: '#9A9AA3',
  textMuted: '#5E5E68',
  accent: '#E8A33D',
  accentPressed: '#C9872E',
  accentSoft: '#3A2E1A',
  danger: '#D9534F',
  success: '#5FB878',
  border: '#2E2E36',
  borderStrong: '#3C3C46',
  scrim: '#000000CC',
} as const;

/* ── Tipografi ─────────────────────────────────────────── */
export const typography = {
  clockDisplay: {
    fontFamily: 'Space Grotesk',
    fontSize: 96,
    fontWeight: '700' as const,
    lineHeight: 1.0,
    letterSpacing: -0.03,
    fontFeature: 'tnum' as const,
  },
  h1: {
    fontFamily: 'Space Grotesk',
    fontSize: 28,
    fontWeight: '600' as const,
    lineHeight: 1.2,
    letterSpacing: -0.01,
  },
  h2: {
    fontFamily: 'Space Grotesk',
    fontSize: 20,
    fontWeight: '600' as const,
    lineHeight: 1.3,
  },
  bodyMd: {
    fontFamily: 'Manrope',
    fontSize: 16,
    fontWeight: '400' as const,
    lineHeight: 1.5,
  },
  bodySm: {
    fontFamily: 'Manrope',
    fontSize: 14,
    fontWeight: '400' as const,
    lineHeight: 1.45,
  },
  labelCaps: {
    fontFamily: 'Space Grotesk',
    fontSize: 12,
    fontWeight: '600' as const,
    letterSpacing: 0.08,
  },
  monoStep: {
    fontFamily: 'Space Grotesk',
    fontSize: 64,
    fontWeight: '700' as const,
    fontFeature: 'tnum' as const,
  },
} as const;

/* ── Border Radius ─────────────────────────────────────── */
export const rounded = {
  none: 0,
  sm: 6,
  md: 10,
  lg: 16,
  pill: 999,
} as const;

/* ── Spacing (4px tabanlı scale) ───────────────────────── */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 48,
  '3xl': 64,
} as const;

/* ── Layout Sabitleri ──────────────────────────────────── */
export const layout = {
  edgePadding: 24,
  touchTargetMin: 48,
  ctaHeight: 56,
} as const;
