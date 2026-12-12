import { useColorScheme } from 'react-native';

/** FraudAware brand colours (see Fraud_Aware/brand/tokens.css). */
export const Brand = {
  ink: '#2B3467',
  coral: '#FF7A66',
  coralDeep: '#C93838',
  sky: '#DDF0FD',
  blush: '#FFE8E1',
  butter: '#FFF3C9',
  mint: '#DBF5E6',
  leaf: '#1B7350',
  berry: '#B0214F',
  /** Story-ring gradient: the coral flag fading into deep coral and berry. */
  ring: ['#FFB36B', '#FF7A66', '#E0457B', '#B0214F'] as const,
};

const light = {
  bg: '#FFFFFF',
  surface: '#F4F5F7',
  surface2: '#EBEDF0',
  text: '#0C0F1A',
  textMuted: '#6B7080',
  border: '#E3E5EA',
  hairline: 'rgba(0,0,0,0.08)',
  primary: '#C93838',
  accent: Brand.coral,
  link: '#2B3467',
  danger: Brand.berry,
  safe: Brand.leaf,
  softSafe: Brand.mint,
  softWarn: Brand.butter,
  softDanger: Brand.blush,
  overlay: 'rgba(0,0,0,0.45)',
};

const dark: typeof light = {
  bg: '#000000',
  surface: '#121318',
  surface2: '#1C1E25',
  text: '#F5F6F8',
  textMuted: '#9A9FAD',
  border: '#262832',
  hairline: 'rgba(255,255,255,0.10)',
  primary: '#FF7A66',
  accent: Brand.coral,
  link: '#AFC2FF',
  danger: '#FF5C8A',
  safe: '#4CD394',
  softSafe: '#0F2A1E',
  softWarn: '#2E2812',
  softDanger: '#331A16',
  overlay: 'rgba(0,0,0,0.65)',
};

export type Palette = typeof light;

export function useTheme(): Palette & { dark: boolean } {
  const scheme = useColorScheme();
  return scheme === 'dark' ? { ...dark, dark: true } : { ...light, dark: false };
}

export const Radius = { sm: 8, md: 12, lg: 18, xl: 24, pill: 999 };
