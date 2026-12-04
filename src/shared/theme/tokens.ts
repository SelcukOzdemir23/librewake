/**
 * TypeScript mirror of the DESIGN.md front matter. Keep the two in sync:
 * every color, size and font in the app comes from here.
 */

export type ColorName =
  | 'bg'
  | 'surface'
  | 'ink'
  | 'inkDim'
  | 'line'
  | 'slot'
  | 'onMission'
  | 'onMissionDim'
  | 'missionLight'
  | 'missionMath'
  | 'missionStep'
  | 'danger'
  | 'ready'
  | 'scrim';

export type Palette = Record<ColorName, string>;

export const palettes: { light: Palette; dark: Palette } = {
  light: {
    bg: '#F2F4F6',
    surface: '#FFFFFF',
    ink: '#1E2230',
    inkDim: '#5C6372',
    line: '#D9DDE3',
    slot: '#DCE3EE',
    onMission: '#161A24',
    onMissionDim: '#4A4330',
    missionLight: '#FFCF3F',
    missionMath: '#8DB7FF',
    missionStep: '#6CD3A1',
    danger: '#B42F25',
    ready: '#1F7A4D',
    scrim: '#1E223099',
  },
  dark: {
    bg: '#161926',
    surface: '#202436',
    ink: '#F1F2F6',
    inkDim: '#9CA3B6',
    line: '#2C3146',
    slot: '#2E3550',
    onMission: '#161A24',
    onMissionDim: '#3F3A2A',
    missionLight: '#E9BC33',
    missionMath: '#7FA6EC',
    missionStep: '#5CC293',
    danger: '#FF7A6E',
    ready: '#5CC293',
    scrim: '#000000B3',
  },
};

/** Font family names equal the bundled file names (assets/fonts). */
export const fonts = {
  regular: 'Archivo-Regular',
  semiBold: 'Archivo-SemiBold',
  semiCondensedSemiBold: 'Archivo-SemiCondensed-SemiBold',
  condensedExtraBold: 'Archivo-Condensed-ExtraBold',
  extraCondensedExtraBold: 'Archivo-ExtraCondensed-ExtraBold',
} as const;

export type TypeVariant =
  | 'numberXl'
  | 'timeXl'
  | 'timeL'
  | 'sentenceL'
  | 'sentenceM'
  | 'title'
  | 'body'
  | 'label'
  | 'caption';

export interface TypeStyle {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  letterSpacing?: number;
  tabular?: boolean;
  /** Upper bound for system font scaling; undefined means uncapped. */
  maxScale?: number;
}

const lh = (size: number, ratio: number) => Math.round(size * ratio);

export const typography: Record<TypeVariant, TypeStyle> = {
  numberXl: {
    fontFamily: fonts.extraCondensedExtraBold,
    fontSize: 96,
    lineHeight: lh(96, 0.85),
    tabular: true,
    maxScale: 1.3,
  },
  timeXl: {
    fontFamily: fonts.condensedExtraBold,
    fontSize: 64,
    lineHeight: lh(64, 0.9),
    tabular: true,
    maxScale: 1.3,
  },
  timeL: { fontFamily: fonts.condensedExtraBold, fontSize: 32, lineHeight: 32, tabular: true },
  sentenceL: {
    fontFamily: fonts.semiCondensedSemiBold,
    fontSize: 28,
    lineHeight: lh(28, 1.12),
    letterSpacing: -0.28,
  },
  sentenceM: { fontFamily: fonts.semiCondensedSemiBold, fontSize: 22, lineHeight: lh(22, 1.2) },
  title: { fontFamily: fonts.semiBold, fontSize: 18, lineHeight: lh(18, 1.3) },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: lh(16, 1.45) },
  label: { fontFamily: fonts.semiBold, fontSize: 13, lineHeight: lh(13, 1.3) },
  caption: { fontFamily: fonts.regular, fontSize: 12, lineHeight: lh(12, 1.35) },
};

export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 32,
  8: 40,
  9: 56,
} as const;

export const radius = {
  none: 0,
  input: 10,
  button: 12,
  block: 14,
  sheet: 20,
} as const;

export const touchTarget = 48;

export const motion = {
  quick: 150,
  standard: 220,
} as const;

/** Underline used by sentence slots (DESIGN.md §5). */
export const slotUnderline = { width: 2, padX: 6, padY: 3, radius: 6, rowGap: 8 } as const;
