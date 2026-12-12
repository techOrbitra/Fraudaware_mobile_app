/**
 * FraudAware design system: "Raise the flag".
 * Soft and bright, built from Fraud_Aware/brand/brand.md:
 * white cards on a sky ground, navy words, coral as the one bright colour.
 * The brand forbids dark backgrounds, so the app is light only.
 */
export const Brand = {
  ink: '#2B3467',
  mute: '#535C87',
  coral: '#FF7A66',
  coralDeep: '#C93838',
  sky: '#DDF0FD',
  blush: '#FFE8E1',
  butter: '#FFF3C9',
  mint: '#DBF5E6',
  leaf: '#1B7350',
  berry: '#B0214F',
  white: '#FFFFFF',
};

const palette = {
  /** App ground: a paler sky so white cards lift off it. */
  bg: '#EEF7FE',
  card: Brand.white,
  surface: '#F5F9FD',
  surface2: '#E6F1FB',
  text: Brand.ink,
  textMuted: Brand.mute,
  border: '#D6E6F5',
  primary: Brand.coralDeep,
  accent: Brand.coral,
  link: Brand.coralDeep,
  danger: Brand.berry,
  safe: Brand.leaf,
  softSafe: Brand.mint,
  softWarn: Brand.butter,
  softDanger: Brand.blush,
  overlay: 'rgba(43,52,103,0.35)',
};

export type Palette = typeof palette;

export function useTheme(): Palette {
  return palette;
}

export const Radius = { sm: 10, md: 14, lg: 20, xl: 26, pill: 999 };

export const Font = {
  head: 'Baloo2_800ExtraBold',
  headSemi: 'Baloo2_700Bold',
  body: 'Hind_400Regular',
  bodyMedium: 'Hind_500Medium',
  bodyBold: 'Hind_700Bold',
};

/** Soft tints used to tell scam types apart, cycling through the brand's pastels. */
export const Tints = [Brand.sky, Brand.blush, Brand.butter, Brand.mint];

/** Gentle card lift, never a heavy shadow. */
export const Lift = {
  shadowColor: '#2B3467',
  shadowOpacity: 0.07,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 2,
};

/** Bottom space screens leave so content can scroll above the floating tab bar. */
export const TAB_SPACE = 120;
