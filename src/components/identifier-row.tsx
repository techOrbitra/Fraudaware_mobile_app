import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { IDENTIFIER_LABELS, rupees, timeAgo } from '@/lib/format';
import { Brand, Font, Radius, useTheme } from '@/lib/theme';
import type { Identifier } from '@/lib/types';

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  phone: 'call', whatsapp: 'logo-whatsapp', telegram: 'paper-plane', email: 'mail', upi: 'wallet',
  website: 'globe', app: 'apps', organization: 'business', social: 'people', other: 'flag',
};

/** A reported number / UPI ID / link, with how often it was reported. */
export function IdentifierRow({ i }: { i: Identifier }) {
  const t = useTheme();
  const lost = rupees(i.amount_lost);
  return (
    <Pressable
      onPress={() => router.push(`/check/${i.id}`)}
      style={({ pressed }) => [styles.row, { backgroundColor: t.card, borderColor: t.border, opacity: pressed ? 0.85 : 1 }]}>
      <View style={[styles.icon, { backgroundColor: Brand.blush }]}>
        <Ionicons name={ICONS[i.type] ?? 'alert-circle-outline'} size={18} color={Brand.coralDeep} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontFamily: Font.bodyBold, fontSize: 14 }} numberOfLines={1}>{i.display}</Text>
        <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 12 }} numberOfLines={1}>
          {IDENTIFIER_LABELS[i.type] ?? i.type}{lost ? ` · ${lost} lost` : ''}{i.last_seen ? ` · ${timeAgo(i.last_seen)} ago` : ''}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={{ color: Brand.coralDeep, fontFamily: Font.head, fontSize: 16 }}>{i.reports}</Text>
        <Text style={{ color: t.textMuted, fontFamily: Font.bodyMedium, fontSize: 11 }}>{i.reports === 1 ? 'report' : 'reports'}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, marginBottom: 8, padding: 12, borderRadius: Radius.xl, borderWidth: 1 },
  icon: { width: 38, height: 38, borderRadius: Radius.lg, alignItems: 'center', justifyContent: 'center' },
});
