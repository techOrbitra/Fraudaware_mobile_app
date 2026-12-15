import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Appearance, StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

/**
 * FraudAware design system: "White and black".
 * Light mode is pure white with black text, dark mode is pure black with white text.
 * Surfaces are separated by thin borders, never by a tint. Colour appears only as a
 * signal: red for danger and money lost, amber for warnings, green for safe.
 */
const light = {
  bg: '#FFFFFF',
  card: '#FFFFFF',
  /** Photo placeholders and the pressed state of a row. */
  pressed: '#F2F2F2',
  text: '#000000',
  textMuted: '#555555',
  textFaint: '#6E6E6E',
  border: '#DEDEDE',
  primary: '#000000',
  onPrimary: '#FFFFFF',
  link: '#000000',
  danger: '#C4161C',
  warn: '#865000',
  safe: '#08723D',
  overlay: 'rgba(0,0,0,0.5)',
};

export type Palette = typeof light;

const dark: Palette = {
  bg: '#000000',
  card: '#000000',
  pressed: '#1A1A1A',
  text: '#FFFFFF',
  textMuted: '#B5B5B5',
  textFaint: '#949494',
  border: '#303030',
  primary: '#FFFFFF',
  onPrimary: '#000000',
  link: '#FFFFFF',
  danger: '#FF6259',
  warn: '#F2B63C',
  safe: '#3FCF8A',
  overlay: 'rgba(40,40,40,0.7)',
};

/* ---- Light, dark, or whatever the phone uses ---- */

export type ThemeMode = 'system' | 'light' | 'dark';
const MODE_KEY = 'fraudaware.theme';
let mode: ThemeMode = 'system';
const listeners = new Set<() => void>();

function apply(next: ThemeMode) {
  mode = next;
  // Keeps native parts (alerts, keyboard, system bars) on the same theme. Not available on web.
  Appearance.setColorScheme?.(next === 'system' ? 'unspecified' : next);
  listeners.forEach((l) => l());
}

/** Resolves once the saved choice is applied, so the app never opens in the wrong theme. */
export const themeReady: Promise<void> = AsyncStorage.getItem(MODE_KEY)
  .then((saved) => {
    if (saved === 'light' || saved === 'dark') apply(saved);
  })
  .catch(() => {});

export function setThemeMode(next: ThemeMode) {
  apply(next);
  AsyncStorage.setItem(MODE_KEY, next).catch(() => {});
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function useThemeMode(): ThemeMode {
  return useSyncExternalStore(subscribe, () => mode, () => mode);
}

export function useIsDark() {
  const system = useColorScheme();
  const chosen = useThemeMode();
  return (chosen === 'system' ? system : chosen) === 'dark';
}

export function useTheme(): Palette {
  return useIsDark() ? dark : light;
}

/** A StyleSheet that depends on the palette. Returns a hook; each theme's sheet is built once. */
export function themed<T extends Record<string, ViewStyle | TextStyle | ImageStyle>>(make: (t: Palette) => T) {
  const sheets = { light: StyleSheet.create(make(light)), dark: StyleSheet.create(make(dark)) };
  return function useStyles() {
    return useIsDark() ? sheets.dark : sheets.light;
  };
}

export const Radius = { sm: 6, md: 8, lg: 10, xl: 12, pill: 999 };

export const Font = {
  head: 'Inter_700Bold',
  headSemi: 'Inter_600SemiBold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodyBold: 'Inter_600SemiBold',
};

/** Bottom space screens leave so content can scroll above the tab bar. */
export const TAB_SPACE = 96;
