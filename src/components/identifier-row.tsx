import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { IDENTIFIER_LABELS, rupees, timeAgo } from '@/lib/format';
import { useTheme } from '@/lib/theme';
import type { Identifier } from '@/lib/types';

export function IdentifierRow({ i }: { i: Identifier }) {
  const t = useTheme();
  const lost = rupees(i.amount_lost);
  return (
    <Pressable onPress={() => router.push(`/check/${i.id}`)} style={({ pressed }) => [styles.idRow, { backgroundColor: pressed ? t.surface : 'transparent' }]}>
      <View style={[styles.idIcon, { backgroundColor: t.softDanger }]}>
        <Ionicons name="flag" size={18} color={t.danger} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontWeight: '700', fontSize: 15 }} numberOfLines={1}>{i.display}</Text>
        <Text style={{ color: t.textMuted, fontSize: 13 }} numberOfLines={1}>
          {IDENTIFIER_LABELS[i.type] ?? i.type} · {i.reports} {i.reports === 1 ? 'report' : 'reports'}{lost ? ` · ${lost} lost` : ''}{i.last_seen ? ` · ${timeAgo(i.last_seen)}` : ''}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={t.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  idRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10 },
  idIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
