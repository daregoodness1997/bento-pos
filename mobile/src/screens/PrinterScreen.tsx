import React, { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, Button, Card, Divider, Field, Muted, Screen, SectionLabel, Stat, colors } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import {
  connectPrinter,
  defaultPrinterConfig,
  disconnectPrinter,
  printerSupportNote,
  printSale,
  scanBleGattPrinters,
  scanClassicBluetoothPrinters,
  scanUsbPrinters,
  type PrinterConfig,
  type PrinterDevice,
  type PrinterMode,
} from '@/services/printer';

export function PrinterScreen() {
  const { data } = useStore();
  const insets = useSafeAreaInsets();
  const [config, setConfig] = useState<PrinterConfig>(defaultPrinterConfig());
  const [devices, setDevices] = useState<PrinterDevice[]>([]);
  const [status, setStatus] = useState('No printer connected.');
  const [busy, setBusy] = useState(false);
  const lastSale = data.sales[0];

  const setMode = (mode: PrinterMode) => {
    setConfig((c) => ({ ...c, mode, selectedDevice: mode === c.mode ? c.selectedDevice : null }));
    setDevices([]);
  };

  const scan = async () => {
    setBusy(true);
    try {
      let list: PrinterDevice[] = [];
      if (config.mode === 'usb') list = await scanUsbPrinters();
      else if (config.mode === 'bluetooth' && config.bluetoothKind === 'classic') list = await scanClassicBluetoothPrinters();
      else if (config.mode === 'bluetooth' && config.bluetoothKind === 'ble') list = await scanBleGattPrinters();
      else if (config.mode === 'network') return Alert.alert('Network printer', 'Enter host/IP and port, then tap Connect.');
      else return Alert.alert('System print', 'System print uses the OS print dialog; no scan needed.');
      setDevices(list);
      setStatus(list.length ? `Found ${list.length} device(s).` : 'No devices found.');
    } catch (e: any) {
      Alert.alert('Scan failed', e?.message || 'Could not scan printers.');
    } finally { setBusy(false); }
  };

  const connect = async () => {
    setBusy(true);
    try {
      const msg = await connectPrinter(config);
      setStatus(`Connected: ${msg}`);
      Alert.alert('Printer connected', msg);
    } catch (e: any) {
      Alert.alert('Connect failed', e?.message || 'Could not connect printer.');
    } finally { setBusy(false); }
  };

  const testPrint = async () => {
    if (!lastSale) return Alert.alert('No sale', 'Record a sale first, then test print.');
    setBusy(true);
    try {
      await printSale(lastSale, data.settings.storeName, config);
      setStatus(`Printed ticket ${lastSale.id}`);
    } catch (e: any) {
      Alert.alert('Print failed', e?.message || 'Could not print.');
    } finally { setBusy(false); }
  };

  const ModeBtn = ({ mode, label }: { mode: PrinterMode; label: string }) => (
    <View style={{ flex: 1 }}>
      <Button label={label} onPress={() => setMode(mode)} variant={config.mode === mode ? 'primary' : 'ghost'} />
    </View>
  );

  return (
    <Screen scroll style={{ gap: 16 }}>
      <View style={{ gap: 4, paddingTop: 8 }}>
        <Text style={{ color: colors.faint, fontSize: 12, fontWeight: '700', letterSpacing: 1.1, textTransform: 'uppercase' }}>Hardware</Text>
        <Text style={{ color: colors.text, fontSize: 30, fontWeight: '700', letterSpacing: -0.4 }}>Printer</Text>
      </View>

      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <SectionLabel>Connection mode</SectionLabel>
          <Badge label={config.mode.toUpperCase()} tone="signal" />
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <ModeBtn mode="bluetooth" label="Bluetooth" />
          <ModeBtn mode="usb" label="USB" />
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <ModeBtn mode="network" label="Network" />
          <ModeBtn mode="system" label="System" />
        </View>

        {config.mode === 'bluetooth' && (
          <View style={{ gap: 10 }}>
            <SectionLabel>Bluetooth type</SectionLabel>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}><Button label="Classic / SPP" onPress={() => setConfig((c) => ({ ...c, bluetoothKind: 'classic', selectedDevice: null }))} variant={config.bluetoothKind === 'classic' ? 'primary' : 'ghost'} /></View>
              <View style={{ flex: 1 }}><Button label="BLE / GATT" onPress={() => setConfig((c) => ({ ...c, bluetoothKind: 'ble', selectedDevice: null }))} variant={config.bluetoothKind === 'ble' ? 'primary' : 'ghost'} /></View>
            </View>
            <Muted>Classic covers most thermal printers. BLE/GATT is for low-energy printers exposing writable characteristics.</Muted>
          </View>
        )}

        {config.mode === 'network' && (
          <View style={{ gap: 10 }}>
            <Field label="Printer host/IP" value={config.networkHost} onChangeText={(v: string) => setConfig((c) => ({ ...c, networkHost: v }))} placeholder="192.168.1.50" autoCapitalize="none" />
            <Field label="Port" value={config.networkPort} onChangeText={(v: string) => setConfig((c) => ({ ...c, networkPort: v }))} keyboardType="numeric" placeholder="9100" />
          </View>
        )}

        <Muted>{printerSupportNote()}</Muted>
        <Divider />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Button label={busy ? 'Working...' : 'Scan'} onPress={scan} variant="ghost" disabled={busy || config.mode === 'system' || config.mode === 'network'} /></View>
          <View style={{ flex: 1 }}><Button label={busy ? 'Working...' : 'Connect'} onPress={connect} disabled={busy} /></View>
        </View>
        <Button label="Test print last sale" onPress={testPrint} variant="ghost" disabled={!lastSale || busy} />
        <Button label="Disconnect" onPress={async () => { await disconnectPrinter(config); setStatus('Disconnected.'); }} variant="ghost" disabled={busy} />
        <Muted>{status}</Muted>
      </Card>

      {devices.length > 0 && (
        <Card style={{ gap: 10 }}>
          <SectionLabel>Devices</SectionLabel>
          {devices.map((d) => {
            const selected = config.selectedDevice?.id === d.id;
            return (
              <View key={d.id} style={{ gap: 8, paddingVertical: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>{d.name}</Text>
                    <Muted>{d.address || d.id}</Muted>
                  </View>
                  <Button label={selected ? 'Selected' : 'Select'} onPress={() => setConfig((c) => ({ ...c, selectedDevice: d }))} variant={selected ? 'primary' : 'ghost'} />
                </View>
                <Divider />
              </View>
            );
          })}
        </Card>
      )}

      <Card style={{ gap: 10 }}>
        <SectionLabel>Status</SectionLabel>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <Stat label="Mode" value={config.mode} />
          <Stat label="Selected" value={config.selectedDevice?.name || 'None'} />
        </View>
        <Muted>Last sale: {lastSale ? `${lastSale.id}` : 'None yet'}</Muted>
      </Card>
      <View style={{ height: insets.bottom }} />
    </Screen>
  );
}
