import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Button, Card, Field, H, Segmented, T } from '@/components/ui';
import { getApiUrl, getServerSettings, pingServer, saveServerSettings, type ServerMode, type ServerSettings } from '@/lib/api';
import { Brand, Font, useTheme } from '@/lib/theme';

type Check = 'idle' | 'checking' | 'ok' | 'down';

const MODES: { key: ServerMode; label: string }[] = [
  { key: 'auto', label: 'Auto' },
  { key: 'online', label: 'Online' },
  { key: 'local', label: 'This PC' },
];

const MODE_HELP: Record<ServerMode, string> = {
  auto: 'Uses the online server first. If it is down, switches to the server on your PC.',
  online: 'Always uses the online server.',
  local: 'Always uses the server running on your PC.',
};

function Status({ state }: { state: Check }) {
  if (state === 'idle') return null;
  const map = {
    checking: { text: 'Checking…', color: Brand.mute },
    ok: { text: 'Working', color: Brand.leaf },
    down: { text: 'Not reachable', color: Brand.coralDeep },
  } as const;
  const s = map[state];
  return <Text style={{ color: s.color, fontFamily: Font.bodyBold, fontSize: 13, marginLeft: 4 }}>{s.text}</Text>;
}

export default function Server() {
  const t = useTheme();
  const [form, setForm] = useState<ServerSettings | null>(null);
  const [online, setOnline] = useState<Check>('idle');
  const [local, setLocal] = useState<Check>('idle');
  const [saved, setSaved] = useState(false);
  const [active, setActive] = useState(getApiUrl());

  useEffect(() => {
    getServerSettings().then((s) => {
      setForm(s);
      setActive(getApiUrl());
    });
  }, []);

  if (!form) return null;

  const test = async () => {
    setOnline('checking');
    setLocal('checking');
    const [a, b] = await Promise.all([pingServer(form.online), pingServer(form.local)]);
    setOnline(a ? 'ok' : 'down');
    setLocal(b ? 'ok' : 'down');
  };

  const save = async () => {
    await saveServerSettings(form);
    setActive(getApiUrl());
    setSaved(true);
  };

  const edit = (patch: Partial<ServerSettings>) => {
    setForm({ ...form, ...patch });
    setSaved(false);
  };

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
      <View style={{ gap: 6 }}>
        <H size={28}>Server</H>
        <T muted>Pick where the app gets stories from. Changes apply right away, no reinstall needed.</T>
      </View>

      <Card tint={Brand.sky} style={{ gap: 4 }}>
        <T muted size={13} bold>
          CONNECTED TO
        </T>
        <T bold>{active}</T>
      </Card>

      <Segmented options={MODES} value={form.mode} onChange={(mode) => edit({ mode })} />
      <T muted size={14}>
        {MODE_HELP[form.mode]}
      </T>

      <View style={{ gap: 6 }}>
        <Field label="Online server" value={form.online} onChangeText={(online) => edit({ online })} autoCapitalize="none" autoCorrect={false} keyboardType="url" icon="cloud-outline" />
        <Status state={online} />
      </View>
      <View style={{ gap: 6 }}>
        <Field label="Server on this PC" value={form.local} onChangeText={(local) => edit({ local })} autoCapitalize="none" autoCorrect={false} keyboardType="url" icon="desktop-outline" />
        <Status state={local} />
        <T muted size={13}>
          On a real phone, use your PC&apos;s Wi-Fi address (like http://192.168.1.10:4000) and keep both on the same Wi-Fi.
        </T>
      </View>

      <View style={{ gap: 10, marginTop: 4 }}>
        <Button title="Test connection" variant="secondary" icon="pulse-outline" onPress={test} />
        <Button title={saved ? 'Saved' : 'Save'} icon={saved ? 'checkmark' : undefined} onPress={save} />
      </View>
    </ScrollView>
  );
}
