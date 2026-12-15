import { Ionicons } from '@expo/vector-icons';
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Font, Radius, useTheme } from '@/lib/theme';

type Option = { label: string; destructive?: boolean; selected?: boolean; onPress?: () => void };
type SheetSpec = { title?: string; options: Option[] };

const SheetContext = createContext<(s: SheetSpec) => void>(() => {});

/** Bottom action sheet (works the same on Android and iOS). */
export function SheetProvider({ children }: { children: ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [spec, setSpec] = useState<SheetSpec | null>(null);
  const show = useCallback((s: SheetSpec) => setSpec(s), []);
  const close = () => setSpec(null);

  return (
    <SheetContext.Provider value={show}>
      {children}
      <Modal visible={!!spec} transparent animationType="slide" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: t.overlay }]} onPress={close} />
        <View style={[styles.sheet, { backgroundColor: t.bg, paddingBottom: insets.bottom + 12 }]}>
          <View style={[styles.grabber, { backgroundColor: t.border }]} />
          {spec?.title && <Text style={[styles.title, { color: t.textMuted }]}>{spec.title}</Text>}
          <View style={[styles.group, { borderColor: t.border }]}>
            {spec?.options.map((o, i) => (
              <Pressable
                key={o.label}
                onPress={() => {
                  close();
                  setTimeout(() => o.onPress?.(), 250);
                }}
                style={({ pressed }) => [styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border }, pressed && { backgroundColor: t.pressed }]}>
                <Text style={{ color: o.destructive ? t.danger : t.text, fontSize: 16, fontFamily: o.destructive ? Font.bodyBold : Font.bodyMedium }}>{o.label}</Text>
                {o.selected && <Ionicons name="checkmark" size={20} color={t.text} />}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </SheetContext.Provider>
  );
}

export const useSheet = () => useContext(SheetContext);

const styles = StyleSheet.create({
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, paddingHorizontal: 14, paddingTop: 8 },
  grabber: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 14 },
  title: { textAlign: 'center', fontSize: 14, fontFamily: Font.bodyBold, marginBottom: 12 },
  group: { borderRadius: Radius.xl, overflow: 'hidden', borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16, paddingHorizontal: 18 },
});
