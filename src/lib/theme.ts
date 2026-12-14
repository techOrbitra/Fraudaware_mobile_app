/**
 * FraudAware design system: "Trusted ledger".
 * Calm and serious, like a banking or security app: a neutral ground, white panels with thin
 * borders, deep navy for text and actions, and red kept for real warnings only.
 * Light only (the brand forbids dark backgrounds).
 */
export const Brand = {
  ink: '#14213D',
  mute: '#5B6478',
  /** Warnings and losses: used sparingly. */
  coral: '#C8442F',
  coralDeep: '#B3261E',
  /** Quiet tinted surfaces (kept near-neutral on purpose). */
  sky: '#EEF2F8',
  blush: '#FBEFEC',
  butter: '#FAF4E4',
  mint: '#E9F5EE',
  leaf: '#1E7A4C',
  berry: '#A4262C',
  gold: '#8A6100',
  white: '#FFFFFF',
};

const palette = {
  bg: '#F4F5F8',
  card: Brand.white,
  surface: '#F9FAFC',
  surface2: '#ECEFF4',
  text: Brand.ink,
  textMuted: Brand.mute,
  textFaint: '#8C93A3',
  border: '#E2E6EE',
  /** Main actions are navy: steady, not alarming. */
  primary: Brand.ink,
  accent: Brand.coral,
  link: '#2453C7',
  danger: Brand.berry,
  safe: Brand.leaf,
  softSafe: Brand.mint,
  softWarn: Brand.butter,
  softDanger: Brand.blush,
  overlay: 'rgba(20,33,61,0.45)',
};

export type Palette = typeof palette;

export function useTheme(): Palette {
  return palette;
}

export const Radius = { sm: 6, md: 8, lg: 10, xl: 12, pill: 999 };

export const Font = {
  head: 'Inter_700Bold',
  headSemi: 'Inter_600SemiBold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodyBold: 'Inter_600SemiBold',
};

/** Category marks share one quiet surface; colour is not used to decorate. */
export const Tints = [Brand.sky, Brand.sky, Brand.sky, Brand.sky];

/** Barely-there elevation; panels mostly rely on their border. */
export const Lift = {
  shadowColor: '#14213D',
  shadowOpacity: 0.04,
  shadowRadius: 6,
  shadowOffset: { width: 0, height: 2 },
  elevation: 1,
};

/** Bottom space screens leave so content can scroll above the tab bar. */
export const TAB_SPACE = 96;
