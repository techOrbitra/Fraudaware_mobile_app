import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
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
import { Brand, Font, Lift, Radius, Tints, useTheme } from '@/lib/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 24, color, style }: { name: IconName; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  const t = useTheme();
  return <Ionicons name={name} size={size} color={color ?? t.text} style={style} />;
}

/** Round soft button holding one icon (used in headers). */
export function IconButton({ name, onPress, color, label, tone = 'card' }: { name: IconName; onPress?: () => void; color?: string; label: string; tone?: 'card' | 'plain' }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 },
        tone === 'card' && { backgroundColor: t.card, borderWidth: StyleSheet.hairlineWidth, borderColor: t.border },
      ]}>
      <Ionicons name={name} size={21} color={color ?? t.text} />
    </Pressable>
  );
}

export function H({ children, size = 22, style, numberOfLines }: { children: ReactNode; size?: number; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  const t = useTheme();
  return (
    <Text numberOfLines={numberOfLines} style={[{ fontFamily: Font.head, fontSize: size, lineHeight: Math.round(size * 1.22), color: t.text }, style]}>
      {children}
    </Text>
  );
}

export function T({ style, muted, bold, size = 15, children, numberOfLines }: {
  style?: StyleProp<TextStyle>;
  muted?: boolean;
  bold?: boolean;
  size?: number;
  children: ReactNode;
  numberOfLines?: number;
}) {
  const t = useTheme();
  return (
    <Text numberOfLines={numberOfLines} style={[{ color: muted ? t.textMuted : t.text, fontSize: size, fontFamily: bold ? Font.bodyBold : Font.body, lineHeight: Math.round(size * 1.45) }, style]}>
      {children}
    </Text>
  );
}

/** Rounded-square avatar (a soft "tile", deliberately not a circle). */
export function Avatar({ uri, name, size = 36 }: { uri?: string | null; name?: string; size?: number }) {
  const t = useTheme();
  const r = Math.round(size * 0.32);
  const src = mediaUrl(uri);
  if (src) return <Image source={src} style={{ width: size, height: size, borderRadius: r, backgroundColor: t.surface2 }} contentFit="cover" />;
  const bg = Tints[(name?.charCodeAt(0) ?? 0) % Tints.length];
  return (
    <View style={{ width: size, height: size, borderRadius: r, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: Brand.ink, fontFamily: Font.head, fontSize: size * 0.46, lineHeight: size * 0.6 }}>{(name?.[0] ?? '?').toUpperCase()}</Text>
    </View>
  );
}

/** White rounded card on the sky ground. */
export function Card({ children, style, onPress, tint }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; tint?: string }) {
  const t = useTheme();
  const base = [styles.card, { backgroundColor: tint ?? t.card, borderColor: tint ? 'transparent' : t.border }, !tint && Lift, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [...base, pressed && { transform: [{ scale: 0.985 }], opacity: 0.95 }]}>
      {children}
    </Pressable>
  );
}

export function Pill({ label, icon, tint, color, onPress, small }: { label: string; icon?: IconName | string; tint?: string; color?: string; onPress?: () => void; small?: boolean }) {
  const t = useTheme();
  const isEmoji = icon && !/^[a-z-]+$/.test(icon);
  const inner = (
    <View style={[styles.pill, { backgroundColor: tint ?? t.surface2, paddingVertical: small ? 3 : 6, paddingHorizontal: small ? 9 : 12 }]}>
      {icon ? (isEmoji ? <Text style={{ fontSize: small ? 11 : 13 }}>{icon}</Text> : <Ionicons name={icon as IconName} size={small ? 12 : 14} color={color ?? t.text} />) : null}
      <Text style={{ color: color ?? t.text, fontFamily: Font.bodyBold, fontSize: small ? 12 : 13 }} numberOfLines={1}>{label}</Text>
    </View>
  );
  return onPress ? <Pressable onPress={onPress}>{inner}</Pressable> : inner;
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
  const bg = variant === 'primary' ? t.primary : variant === 'secondary' ? t.card : 'transparent';
  const fg = variant === 'primary' ? '#FFFFFF' : t.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={({ pressed }) => [
        { height: 52, borderRadius: Radius.pill, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 22, opacity: disabled ? 0.4 : pressed ? 0.85 : 1 },
        variant === 'secondary' && { borderWidth: 1.5, borderColor: t.border },
        style,
      ]}>
      {loading ? <ActivityIndicator color={fg} /> : (
        <>
          {icon && <Ionicons name={icon} size={19} color={fg} />}
          <Text style={{ color: fg, fontFamily: Font.bodyBold, fontSize: 16 }}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Field(props: TextInputProps & { icon?: IconName; label?: string }) {
  const t = useTheme();
  const { icon, label, style, ...rest } = props;
  return (
    <View style={{ gap: 6 }}>
      {label && <Text style={{ color: t.textMuted, fontFamily: Font.bodyBold, fontSize: 13, marginLeft: 4 }}>{label}</Text>}
      <View style={[styles.field, { backgroundColor: t.card, borderColor: t.border }]}>
        {icon && <Ionicons name={icon} size={19} color={t.textMuted} />}
        <TextInput placeholderTextColor="#8A91B4" style={[{ flex: 1, color: t.text, fontSize: 16, fontFamily: Font.body, paddingVertical: 13 }, style]} {...rest} />
      </View>
    </View>
  );
}

/** Segmented control (two or three options in one rounded track). */
export function Segmented<K extends string>({ options, value, onChange }: { options: { key: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  const t = useTheme();
  return (
    <View style={[styles.segment, { backgroundColor: t.surface2 }]}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable key={o.key} onPress={() => onChange(o.key)} style={[styles.segmentItem, on && { backgroundColor: t.card, ...Lift }]}>
            <Text style={{ color: on ? t.text : t.textMuted, fontFamily: Font.bodyBold, fontSize: 14 }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const t = useTheme();
  return (
    <View style={styles.section}>
      <H size={20}>{title}</H>
      {action && (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={{ color: t.link, fontFamily: Font.bodyBold, fontSize: 14 }}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function Empty({ icon, title, body, action }: { icon: IconName; title: string; body?: string; action?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 48, paddingHorizontal: 32, gap: 10 }}>
      <View style={{ width: 84, height: 84, borderRadius: 28, backgroundColor: Brand.blush, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-6deg' }] }}>
        <Ionicons name={icon} size={38} color={Brand.coralDeep} />
      </View>
      <H size={22} style={{ textAlign: 'center', marginTop: 6 }}>{title}</H>
      {body ? <T muted style={{ textAlign: 'center' }}>{body}</T> : null}
      {action}
    </View>
  );
}

export function Loading() {
  return (
    <View style={{ padding: 40, alignItems: 'center' }}>
      <ActivityIndicator color={Brand.coral} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.xl, borderWidth: StyleSheet.hairlineWidth, padding: 16 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: Radius.pill, alignSelf: 'flex-start' },
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: Radius.lg, borderWidth: 1.5, paddingHorizontal: 16 },
  segment: { flexDirection: 'row', borderRadius: Radius.pill, padding: 4 },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: Radius.pill },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, marginTop: 22, marginBottom: 10 },
});
