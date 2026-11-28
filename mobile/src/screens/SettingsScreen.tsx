import React from 'react';
import { Text, View } from 'react-native';
import { Badge, Button, Card, Divider, Muted, Screen, SectionLabel, Stat, colors } from '@/components/ui';
import { useStore } from '@/context/StoreContext';

export function SettingsScreen() {
  const { currentUser, data, sync, setOnline, signOut } = useStore();
  return (
    <Screen scroll style={{ gap: 16 }}>
      <View style={{ gap: 4, paddingTop: 8 }}>
        <Text style={{ color: colors.faint, fontSize: 12, fontWeight: '700', letterSpacing: 1.1, textTransform: 'uppercase' }}>Account</Text>
        <Text style={{ color: colors.text, fontSize: 30, fontWeight: '700', letterSpacing: -0.4 }}>Settings</Text>
      </View>

      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <SectionLabel>Device status</SectionLabel>
          <Badge label={sync.online ? 'Online' : 'Offline'} tone={sync.online ? 'mint' : 'signal'} />
        </View>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <Stat label="Pending" value={String(sync.pendingChanges)} tone={sync.pendingChanges ? 'signal' : undefined} />
          <Stat label="Sales" value={String(data.sales.length)} />
        </View>
        <Muted>Last sync: {sync.lastSyncedAt ? new Date(sync.lastSyncedAt).toLocaleString() : 'Never'}</Muted>
        <Divider />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Button label="Go online" onPress={() => setOnline(true)} variant={sync.online ? 'primary' : 'ghost'} /></View>
          <View style={{ flex: 1 }}><Button label="Go offline" onPress={() => setOnline(false)} variant={!sync.online ? 'primary' : 'ghost'} /></View>
        </View>
      </Card>

      <Card style={{ gap: 10 }}>
        <SectionLabel>Signed in</SectionLabel>
        <Text style={{ color: colors.text, fontSize: 22, fontWeight: '700', letterSpacing: -0.3 }}>{currentUser?.name}</Text>
        <Muted>{currentUser?.role} · {currentUser?.email}</Muted>
        <Muted>{data.settings.storeName} · {data.settings.terminalId}</Muted>
        <Divider />
        <Button label="Sign out" onPress={signOut} variant="ghost" />
      </Card>
    </Screen>
  );
}
