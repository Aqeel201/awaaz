/**
 * Awaaz design tokens — copied 1:1 from the Figma "Design System" page
 * (design/design-system.png, design/README.md). Do not invent values here:
 * if the design changes, update this file and docs/DESIGN_SYSTEM.md together.
 */

export type ColorScheme = 'light' | 'dark';

export interface Palette {
  /** Primary / Teal */
  primary: string;
  /** Darker end of the primary button gradient */
  primaryPressed: string;
  /** Text/icon colour on top of primary */
  onPrimary: string;
  /** Tonal (soft) primary background, e.g. "Sun kar dekhein" button */
  primarySoft: string;
  /** Text on primarySoft */
  onPrimarySoft: string;
  /** Accent / Coral */
  accent: string;
  accentSoft: string;
  amber: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  bg: string;
  surface: string;
  surface2: string;
  border: string;
  text: string;
  text2: string;
  text3: string;
}

export const lightColors: Palette = {
  primary: '#0F9D8A',
  primaryPressed: '#0B8173',
  onPrimary: '#FFFFFF',
  primarySoft: '#DDF3EF',
  onPrimarySoft: '#0A6B5F',
  accent: '#FF7A59',
  accentSoft: '#FFE7DF',
  amber: '#FFB547',
  success: '#1FA463',
  successSoft: '#DDF5E8',
  danger: '#E5484D',
  dangerSoft: '#FDE4E4',
  bg: '#FAF7F2',
  surface: '#FFFFFF',
  surface2: '#F2EDE5',
  border: '#E8E1D6',
  text: '#14201F',
  text2: '#5B6866',
  text3: '#98A29F',
};

export const darkColors: Palette = {
  primary: '#2CC4AE',
  primaryPressed: '#22A893',
  onPrimary: '#062521',
  // Not on the design-system board: derived (primary at ~16% over dark surface).
  primarySoft: '#133A35',
  onPrimarySoft: '#2CC4AE',
  accent: '#FF8C6E',
  accentSoft: '#3A2019',
  amber: '#FFC56B',
  success: '#3CCB85',
  successSoft: '#123526',
  danger: '#FF6B6F',
  // Not on the design-system board: derived (danger at ~16% over dark surface).
  dangerSoft: '#3A1C1E',
  bg: '#0C1312',
  surface: '#16211F',
  surface2: '#1E2B29',
  border: '#263431',
  text: '#F1F5F4',
  text2: '#A7B4B1',
  text3: '#6B7976',
};

export const colors: Record<ColorScheme, Palette> = { light: lightColors, dark: darkColors };

/** Assistant personality modes. Each one tints the orb. */
export type ModeName = 'madadgar' | 'dost' | 'sukoon' | 'josh';

export interface OrbPalette {
  /** Centre highlight of the orb body */
  light: string;
  /** Middle stop (also the halo inner colour) */
  mid: string;
  /** Outer stop (also the ring start colour) */
  deep: string;
}

export const modes: Record<ModeName, { label: string; dot: string; orb: OrbPalette }> = {
  madadgar: { label: 'Madadgar', dot: '#0F9D8A', orb: { light: '#FFC56B', mid: '#FF7A59', deep: '#12B3A0' } },
  dost: { label: 'Dost', dot: '#FF5C8A', orb: { light: '#FFD9B8', mid: '#FF5C8A', deep: '#FF9A62' } },
  sukoon: { label: 'Sukoon', dot: '#5CC8E0', orb: { light: '#D6F8F0', mid: '#5CC8E0', deep: '#2F7BD8' } },
  josh: { label: 'Josh', dot: '#FF8A00', orb: { light: '#FFE066', mid: '#FF8A00', deep: '#E5383B' } },
};

export const MODE_ORDER: ModeName[] = ['madadgar', 'dost', 'sukoon', 'josh'];

/** State palettes that override the mode palette (Done = green, Offline = grey). */
export const stateOrbPalettes: { done: OrbPalette; offline: OrbPalette } = {
  done: { light: '#E8FFF2', mid: '#5BD69A', deep: '#12B3A0' },
  offline: { light: '#E9ECEB', mid: '#B9C1BF', deep: '#8A9592' },
};

/** Centre tab mic button gradient (top-left → bottom-right). */
export const tabMicGradient = ['#FFB547', '#FF7A59', '#0F9D8A'] as const;

/** Splash background gradient (top → bottom). */
export const splashGradient: Record<ColorScheme, readonly [string, string]> = {
  light: ['#F6FBF9', '#FFF1EA'],
  dark: ['#0A6B5F', '#062F2A'],
};

export const fontFamily = {
  regular: 'PlusJakartaSans-Medium',
  medium: 'PlusJakartaSans-Medium',
  semibold: 'PlusJakartaSans-SemiBold',
  bold: 'PlusJakartaSans-Bold',
  extrabold: 'PlusJakartaSans-ExtraBold',
} as const;

export type TypeVariant = 'display' | 'h1' | 'h2' | 'title' | 'body' | 'bodySmall' | 'caption' | 'overline';

export interface TypeStyle {
  fontSize: number;
  lineHeight: number;
  fontWeight: '500' | '600' | '700' | '800';
  fontFamily: string;
  letterSpacing?: number;
}

const fam = (w: TypeStyle['fontWeight']) =>
  w === '800' ? fontFamily.extrabold : w === '700' ? fontFamily.bold : w === '600' ? fontFamily.semibold : fontFamily.medium;

const t = (fontSize: number, lineHeight: number, fontWeight: TypeStyle['fontWeight'], letterSpacing?: number): TypeStyle => ({
  fontSize,
  lineHeight,
  fontWeight,
  fontFamily: fam(fontWeight),
  ...(letterSpacing !== undefined ? { letterSpacing } : {}),
});

/** Type scale (size / line-height · weight) from the design system board. */
export const typography: Record<TypeVariant, TypeStyle> = {
  display: t(32, 45, '800'),
  h1: t(26, 36, '800'),
  h2: t(20, 28, '700'),
  title: t(17, 24, '700'),
  body: t(15, 21, '500'),
  bodySmall: t(13, 18, '500'),
  caption: t(12, 17, '600'),
  overline: t(12, 17, '800', 1),
};

/** 4-pt spacing scale. */
export const spacing = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 32, xxxl: 40 } as const;

export const radii = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 } as const;

/** Component metrics read off the design. */
export const components = {
  button: { height: 54, radius: 18, fontSize: 16 },
  chip: { height: 36, radius: 18, fontSize: 13.5 },
  modeSwitch: { height: 46, radius: 23, segmentHeight: 38, dot: 8 },
  tabBar: { height: 90, micRadius: 28, micRingRadius: 34 },
  minTapTarget: 44,
} as const;

/**
 * Screen background tints (screens 02–07): two soft radial washes over `bg`,
 * teal from the top-left and coral from the top-right. Light values are from the
 * design SVGs (tintA/tintB); dark is derived (dark primary/accent at low opacity).
 */
export const screenTint: Record<ColorScheme, { teal: string; tealOpacity: number; coral: string; coralOpacity: number }> = {
  light: { teal: '#BFEDE5', tealOpacity: 0.85, coral: '#FFD9CC', coralOpacity: 0.8 },
  dark: { teal: '#2CC4AE', tealOpacity: 0.16, coral: '#FF8C6E', coralOpacity: 0.1 },
};

/**
 * Card / floating-chip shadow from the design: two flat offsets (y+2 at 4%, y+6 at 5%)
 * of #3A2E1E, no blur. Written as CSS box-shadow (RN 0.76+).
 */
export const cardShadow: Record<ColorScheme, string> = {
  light: '0px 2px 0px rgba(58, 46, 30, 0.04), 0px 6px 0px rgba(58, 46, 30, 0.05)',
  dark: '0px 2px 0px rgba(0, 0, 0, 0.18), 0px 6px 0px rgba(0, 0, 0, 0.22)',
};
