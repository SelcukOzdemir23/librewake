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
    bg: '#F4F0E8',
    surface: '#FFFCF6',
    ink: '#2B2622',
    inkDim: '#6A6158',
    line: '#E3DBCE',
    slot: '#EAE1D2',
    onMission: '#1F1A15',
    onMissionDim: '#4D4434',
    missionLight: '#FFCF3F',
    missionMath: '#9DC0FF',
    missionStep: '#79D6A8',
    danger: '#B03A2E',
    ready: '#2E7A4F',
    scrim: '#2B262299',
  },
  dark: {
    bg: '#191612',
    surface: '#231F1A',
    ink: '#F2ECE3',
    inkDim: '#ABA194',
    line: '#3A332C',
    slot: '#3B332A',
    onMission: '#1F1A15',
    onMissionDim: '#433B2D',
    missionLight: '#E7BB3A',
    missionMath: '#86ABEA',
    missionStep: '#62C496',
    danger: '#FF8A7A',
    ready: '#6CCB94',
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
