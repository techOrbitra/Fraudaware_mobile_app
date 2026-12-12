import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { mediaUrl } from '@/lib/api';
import { Brand, Radius, useTheme } from '@/lib/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 26, color, style }: { name: IconName; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  const t = useTheme();
  return <Ionicons name={name} size={size} color={color ?? t.text} style={style} />;
}

export function IconButton({ name, onPress, size = 26, color, label }: { name: IconName; onPress?: () => void; size?: number; color?: string; label: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1, padding: 4 })}>
      <Icon name={name} size={size} color={color} />
    </Pressable>
  );
}

export function T({ style, muted, weight, size = 14, children, numberOfLines }: {
  style?: StyleProp<TextStyle>;
  muted?: boolean;
  weight?: '400' | '500' | '600' | '700' | '800';
  size?: number;
  children: ReactNode;
  numberOfLines?: number;
}) {
  const t = useTheme();
  return (
    <Text numberOfLines={numberOfLines} style={[{ color: muted ? t.textMuted : t.text, fontSize: size, fontWeight: weight ?? '400', lineHeight: Math.round(size * 1.35) }, style]}>
      {children}
    </Text>
  );
}

/** Circular avatar; falls back to the user's first letter on a soft brand colour. */
export function Avatar({ uri, name, size = 32 }: { uri?: string | null; name?: string; size?: number }) {
  const t = useTheme();
  const src = mediaUrl(uri);
  if (src) return <Image source={src} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: t.surface2 }} contentFit="cover" />;
  const palette = [Brand.sky, Brand.blush, Brand.butter, Brand.mint];
  const bg = palette[(name?.charCodeAt(0) ?? 0) % palette.length];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: Brand.ink, fontWeight: '700', fontSize: size * 0.42 }}>{(name?.[0] ?? '?').toUpperCase()}</Text>
    </View>
  );
}

/** Instagram-style gradient ring around content (seen = grey ring). */
export function Ring({ size, seen, children, thickness = 2.5 }: { size: number; seen?: boolean; children: ReactNode; thickness?: number }) {
  const t = useTheme();
  const inner = size - thickness * 2;
  return (
    <LinearGradient
      colors={seen ? [t.border, t.border] : (Brand.ring as unknown as [string, string, ...string[]])}
      start={{ x: 0, y: 1 }}
      end={{ x: 1, y: 0 }}
      style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: inner, height: inner, borderRadius: inner / 2, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }}>
        {children}
      </View>
    </LinearGradient>
  );
}

export function Button({ title, onPress, loading, disabled, variant = 'primary', icon, style }: {
  title: string;
  onPress?: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost';
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const bg = variant === 'primary' ? t.primary : variant === 'secondary' ? t.surface2 : 'transparent';
  const fg = variant === 'primary' ? '#FFFFFF' : t.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={({ pressed }) => [
        { height: 44, borderRadius: Radius.md, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 16, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        style,
      ]}>
      {loading ? <ActivityIndicator color={fg} /> : (
        <>
          {icon && <Ionicons name={icon} size={18} color={fg} />}
          <Text style={{ color: fg, fontWeight: '600', fontSize: 15 }}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Field(props: TextInputProps & { icon?: IconName }) {
  const t = useTheme();
  const { icon, style, ...rest } = props;
  return (
    <View style={[styles.field, { backgroundColor: t.surface, borderColor: t.border }]}>
      {icon && <Ionicons name={icon} size={18} color={t.textMuted} />}
      <TextInput placeholderTextColor={t.textMuted} style={[{ flex: 1, color: t.text, fontSize: 15, paddingVertical: 12 }, style]} {...rest} />
    </View>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={{ paddingHorizontal: 14, height: 34, borderRadius: Radius.sm + 2, justifyContent: 'center', backgroundColor: active ? t.text : t.surface2 }}>
      <Text style={{ color: active ? t.bg : t.text, fontWeight: '600', fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

export function Empty({ icon, title, body, action }: { icon: IconName; title: string; body?: string; action?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 56, paddingHorizontal: 32, gap: 10 }}>
      <View style={{ width: 76, height: 76, borderRadius: 38, borderWidth: 2, borderColor: t.text, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={34} color={t.text} />
      </View>
      <T size={20} weight="800" style={{ textAlign: 'center' }}>{title}</T>
      {body ? <T muted style={{ textAlign: 'center' }}>{body}</T> : null}
      {action}
    </View>
  );
}

export function Loading() {
  const t = useTheme();
  return (
    <View style={{ padding: 32, alignItems: 'center' }}>
      <ActivityIndicator color={t.textMuted} />
    </View>
  );
}

export function Divider() {
  const t = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.border }} />;
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: Radius.md, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14 },
});
