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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { mediaUrl } from '@/lib/api';
import { category } from '@/lib/format';
import { Brand, Family, Font, Lift, Radius, useTheme } from '@/lib/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 24, color, style }: { name: IconName; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  const t = useTheme();
  return <Ionicons name={name} size={size} color={color ?? t.text} style={style} />;
}

/** Square header button holding one icon. */
export function IconButton({ name, onPress, color, label, tone = 'card' }: { name: IconName; onPress?: () => void; color?: string; label: string; tone?: 'card' | 'plain' | 'deep' }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        { width: 40, height: 40, borderRadius: Radius.lg, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 },
        tone === 'card' && { backgroundColor: t.card, borderWidth: 1, borderColor: t.border },
        tone === 'deep' && { backgroundColor: Brand.deepSoft },
      ]}>
      <Ionicons name={name} size={20} color={color ?? (tone === 'deep' ? Brand.onDeep : t.text)} />
    </Pressable>
  );
}

/** Deep navy header shared by every tab. */
export function Band({ title, subtitle, right, children }: { title?: string; subtitle?: string; right?: ReactNode; children?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: Brand.deep, paddingTop: insets.top + 10, paddingBottom: 16, paddingHorizontal: 16 }}>
      {title && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40 }}>
          <Text accessibilityRole="header" style={{ color: Brand.onDeep, fontFamily: Font.head, fontSize: 24, letterSpacing: -0.5 }}>{title}</Text>
          {right}
        </View>
      )}
      {subtitle && <Text style={{ color: Brand.onDeepMuted, fontFamily: Font.body, fontSize: 14, lineHeight: 20 }}>{subtitle}</Text>}
      {children}
    </View>
  );
}

export function H({ children, size = 20, style, numberOfLines }: { children: ReactNode; size?: number; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  const t = useTheme();
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[{ fontFamily: size >= 22 ? Font.head : Font.headSemi, fontSize: size, lineHeight: Math.round(size * 1.3), color: t.text, letterSpacing: size >= 22 ? -0.4 : -0.2 }, style]}>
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
    <Text numberOfLines={numberOfLines} style={[{ color: muted ? t.textMuted : t.text, fontSize: size, fontFamily: bold ? Font.bodyBold : Font.body, lineHeight: Math.round(size * 1.5) }, style]}>
      {children}
    </Text>
  );
}

/** Small uppercase label used above groups and values. */
export function Label({ children, color, style }: { children: ReactNode; color?: string; style?: StyleProp<TextStyle> }) {
  const t = useTheme();
  return <Text style={[{ color: color ?? t.textMuted, fontFamily: Font.bodyBold, fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase' }, style]}>{children}</Text>;
}

/** Circular avatar with an initial when there is no photo. */
export function Avatar({ uri, name, size = 36 }: { uri?: string | null; name?: string; size?: number }) {
  const t = useTheme();
  const src = mediaUrl(uri);
  if (src) return <Image source={src} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: t.surface2 }} contentFit="cover" />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: Brand.deep, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: Brand.onDeep, fontFamily: Font.headSemi, fontSize: size * 0.4 }}>{(name?.[0] ?? '?').toUpperCase()}</Text>
    </View>
  );
}

/** Square mark for a scam category: a white icon on its family's deep colour. */
export function CategoryMark({ id, size = 40 }: { id?: string | null; size?: number }) {
  const c = category(id);
  return (
    <View style={{ width: size, height: size, borderRadius: Radius.lg, backgroundColor: Family[c.family], alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={c.icon} size={Math.round(size * 0.5)} color="#FFFFFF" />
    </View>
  );
}

/** White panel with a thin border. */
export function Card({ children, style, onPress, tint }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; tint?: string }) {
  const t = useTheme();
  const base = [styles.card, { backgroundColor: tint ?? t.card, borderColor: tint ? 'transparent' : t.border }, !tint && Lift, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [...base, pressed && { opacity: 0.85 }]}>
      {children}
    </Pressable>
  );
}

/** A number with a label under it, for use on the deep header. */
export function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={{ color: Brand.onDeep, fontFamily: Font.head, fontSize: 20, letterSpacing: -0.4 }} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={{ color: Brand.onDeepMuted, fontFamily: Font.bodyMedium, fontSize: 12 }} numberOfLines={1}>{label}</Text>
    </View>
  );
}

export function Pill({ label, icon, tint, color, onPress, small }: { label: string; icon?: IconName | string; tint?: string; color?: string; onPress?: () => void; small?: boolean }) {
  const t = useTheme();
  const isIcon = icon && /^[a-z-]+$/.test(icon);
  const inner = (
    <View style={[styles.pill, { backgroundColor: tint ?? t.surface2, paddingVertical: small ? 3 : 5, paddingHorizontal: small ? 8 : 10 }]}>
      {isIcon ? <Ionicons name={icon as IconName} size={small ? 12 : 13} color={color ?? t.text} /> : null}
      <Text style={{ color: color ?? t.text, fontFamily: Font.bodyBold, fontSize: small ? 11 : 12 }} numberOfLines={1}>{label}</Text>
    </View>
  );
  return onPress ? <Pressable onPress={onPress}>{inner}</Pressable> : inner;
}

export function Button({ title, onPress, loading, disabled, variant = 'primary', icon, style }: {
  title: string;
  onPress?: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent';
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const bg = variant === 'primary' ? t.primary : variant === 'accent' ? Brand.coral : variant === 'danger' ? Brand.coralDeep : variant === 'secondary' ? t.card : 'transparent';
  const fg = variant === 'primary' || variant === 'danger' || variant === 'accent' ? '#FFFFFF' : variant === 'ghost' ? t.link : t.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={({ pressed }) => [
        { height: 48, borderRadius: Radius.lg, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 20, opacity: disabled ? 0.4 : pressed ? 0.85 : 1 },
        variant === 'secondary' && { borderWidth: 1, borderColor: t.border },
        style,
      ]}>
      {loading ? <ActivityIndicator color={fg} /> : (
        <>
          {icon && <Ionicons name={icon} size={18} color={fg} />}
          <Text style={{ color: fg, fontFamily: Font.bodyBold, fontSize: 15 }}>{title}</Text>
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
      {label && <Text style={{ color: t.text, fontFamily: Font.bodyBold, fontSize: 13 }}>{label}</Text>}
      <View style={[styles.field, { backgroundColor: t.card, borderColor: t.border }]}>
        {icon && <Ionicons name={icon} size={18} color={t.textMuted} />}
        <TextInput placeholderTextColor={t.textFaint} style={[{ flex: 1, color: t.text, fontSize: 15, fontFamily: Font.body, paddingVertical: 12 }, style]} {...rest} />
      </View>
    </View>
  );
}

/** Underlined tabs (two or three options). */
export function Segmented<K extends string>({ options, value, onChange }: { options: { key: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  const t = useTheme();
  return (
    <View style={[styles.segment, { borderColor: t.border }]}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable key={o.key} onPress={() => onChange(o.key)} style={[styles.segmentItem, { borderBottomColor: on ? Brand.coral : 'transparent' }]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            <Text style={{ color: on ? t.text : t.textMuted, fontFamily: on ? Font.bodyBold : Font.bodyMedium, fontSize: 14 }}>{o.label}</Text>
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
      <Label style={{ color: t.text }}>{title}</Label>
      {action && (
        <Pressable onPress={onAction} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Text style={{ color: t.link, fontFamily: Font.bodyBold, fontSize: 13 }}>{action}</Text>
          <Ionicons name="chevron-forward" size={14} color={t.link} />
        </Pressable>
      )}
    </View>
  );
}

export function Empty({ icon, title, body, action }: { icon: IconName; title: string; body?: string; action?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 48, paddingHorizontal: 32, gap: 8 }}>
      <View style={{ width: 56, height: 56, borderRadius: Radius.xl, backgroundColor: t.card, borderWidth: 1, borderColor: t.border, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={26} color={t.textMuted} />
      </View>
      <H size={18} style={{ textAlign: 'center', marginTop: 8 }}>{title}</H>
      {body ? <T muted size={14} style={{ textAlign: 'center' }}>{body}</T> : null}
      {action}
    </View>
  );
}

export function Loading() {
  return (
    <View style={{ padding: 40, alignItems: 'center' }}>
      <ActivityIndicator color={Brand.ink} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.xl, borderWidth: 1, padding: 16 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: Radius.sm, alignSelf: 'flex-start' },
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: Radius.lg, borderWidth: 1, paddingHorizontal: 14 },
  segment: { flexDirection: 'row', borderBottomWidth: 1, gap: 22 },
  segmentItem: { paddingVertical: 11, borderBottomWidth: 3, marginBottom: -1 },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, marginTop: 24, marginBottom: 10 },
});
