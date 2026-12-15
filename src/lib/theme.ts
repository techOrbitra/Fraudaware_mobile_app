/**
 * FraudAware design system: "Deep and clear".
 * Pure white pages under a deep navy header. Colour is strong and has a job:
 * navy for structure and actions, coral for reporting and the selected tab, red for danger.
 */
export const Brand = {
  /** Header band, main buttons, selected tab. */
  deep: '#0B1F5C',
  deepSoft: '#20367C',
  onDeep: '#FFFFFF',
  onDeepMuted: '#C3CDEE',
  ink: '#0A1433',
  mute: '#4C5675',
  /** Brand coral: the Report button and selection marks. */
  coral: '#D93B27',
  coralDeep: '#C4161C',
  sky: '#E8EDFC',
  blush: '#FDE7E5',
  butter: '#FFF0CC',
  mint: '#DDF5E7',
  leaf: '#08723D',
  berry: '#B00F2A',
  gold: '#865000',
  white: '#FFFFFF',
};

const palette = {
  bg: Brand.white,
  card: Brand.white,
  surface: '#F5F7FD',
  surface2: '#EBEFF9',
  text: Brand.ink,
  textMuted: Brand.mute,
  textFaint: '#6F7893',
  border: '#DCE2F0',
  primary: Brand.deep,
  accent: Brand.coral,
  link: '#1A45D1',
  danger: Brand.berry,
  safe: Brand.leaf,
  softSafe: Brand.mint,
  softWarn: Brand.butter,
  softDanger: Brand.blush,
  overlay: 'rgba(10,20,51,0.55)',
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

/** One deep colour per family of scams, so a type is recognisable at a glance. */
export const Family = {
  money: '#0B6B4F',
  digital: '#1A45D1',
  work: '#9A4A00',
  people: '#7A1F6B',
  other: '#3B4668',
};

/** Barely-there elevation; panels mostly rely on their border. */
export const Lift = {
  shadowColor: '#0A1433',
  shadowOpacity: 0.04,
  shadowRadius: 6,
  shadowOffset: { width: 0, height: 2 },
  elevation: 1,
};

/** Bottom space screens leave so content can scroll above the tab bar. */
export const TAB_SPACE = 96;
