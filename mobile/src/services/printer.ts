import { Buffer } from 'buffer';
import { Platform } from 'react-native';
import type { SaleRecord } from '@/types/store';
import { formatNaira } from '@/utils/format';

export type PrinterMode = 'bluetooth' | 'usb' | 'network' | 'system';
export type BluetoothKind = 'classic' | 'ble';

export interface PrinterDevice {
  id: string;
  name: string;
  kind: PrinterMode | 'ble-gatt';
  address?: string;
  vendorId?: string;
  productId?: string;
  host?: string;
  port?: number;
  raw?: any;
}

export interface PrinterConfig {
  mode: PrinterMode;
  bluetoothKind: BluetoothKind;
  networkHost: string;
  networkPort: string;
  paperWidth: 32 | 48;
  selectedDevice?: PrinterDevice | null;
}

export const defaultPrinterConfig = (): PrinterConfig => ({
  mode: 'bluetooth',
  bluetoothKind: 'classic',
  networkHost: '',
  networkPort: '9100',
  paperWidth: 32,
  selectedDevice: null,
});

const enc = new TextEncoder();
const push = (b: number[], v: number[]) => b.push(...v);
const txt = (b: number[], v: string) => b.push(...Array.from(enc.encode(v)));
const line = (b: number[], v = '') => txt(b, `${v}\n`);
const pad = (left: string, right: string, w: number) => {
  const l = left.length > w - right.length - 1 ? left.slice(0, Math.max(1, w - right.length - 1)) : left;
  return `${l}${' '.repeat(Math.max(1, w - l.length - right.length))}${right}`;
};

export function buildReceiptEscPos(sale: SaleRecord, storeName: string, width: 32 | 48 = 32): Uint8Array {
  const b: number[] = [];
  push(b, [27, 64, 27, 97, 1, 27, 69, 1, 29, 33, 17]);
  line(b, storeName.toUpperCase());
  push(b, [29, 33, 0, 27, 69, 0]);
  line(b, `Ticket ${sale.id}`);
  line(b, `${sale.date} ${sale.time}`);
  push(b, [27, 97, 0]);
  line(b, '-'.repeat(width));
  sale.lines.forEach((l) => line(b, pad(`${l.name} x${l.quantity}`, formatNaira(l.unitPrice * l.quantity), width)));
  line(b, '-'.repeat(width));
  line(b, pad('Subtotal', formatNaira(sale.subtotal), width));
  line(b, pad('VAT', formatNaira(sale.vat), width));
  push(b, [27, 69, 1]);
  line(b, pad('TOTAL', formatNaira(sale.total), width));
  push(b, [27, 69, 0]);
  line(b, pad('Tender', sale.tender, width));
  line(b, pad('Status', sale.status, width));
  push(b, [27, 97, 1]);
  line(b, 'Thank you for your business.');
  push(b, [27, 100, 3, 29, 86, 0]);
  return Uint8Array.from(b);
}

function receiptText(sale: SaleRecord, storeName: string, width: 32 | 48 = 32) {
  const lines: string[] = [];
  const center = (s: string) => {
    const t = s.slice(0, width);
    const left = Math.max(0, Math.floor((width - t.length) / 2));
    return `${' '.repeat(left)}${t}`;
  };
  lines.push(center(storeName.toUpperCase()));
  lines.push(center(`Ticket ${sale.id}`));
  lines.push(center(`${sale.date} ${sale.time}`));
  lines.push('-'.repeat(width));
  sale.lines.forEach((l) => lines.push(pad(`${l.name} x${l.quantity}`, formatNaira(l.unitPrice * l.quantity), width)));
  lines.push('-'.repeat(width));
  lines.push(pad('Subtotal', formatNaira(sale.subtotal), width));
  lines.push(pad('VAT', formatNaira(sale.vat), width));
  lines.push(pad('TOTAL', formatNaira(sale.total), width));
  lines.push(pad('Tender', sale.tender, width));
  lines.push(pad('Status', sale.status, width));
  lines.push('');
  lines.push(center('Thank you for your business.'));
  lines.push('\n\n\n');
  return lines.join('\n');
}

async function getThermal() {
  try {
    const mod: any = await import('react-native-thermal-receipt-printer');
    return mod;
  } catch (e: any) {
    throw new Error('Native thermal printer module unavailable. Use an Expo dev build/prebuild after installing react-native-thermal-receipt-printer.');
  }
}

let bleManager: any = null;
async function getBleManager() {
  if (bleManager) return bleManager;
  try {
    const { BleManager } = await import('react-native-ble-plx');
    bleManager = new BleManager();
    return bleManager;
  } catch {
    throw new Error('BLE module unavailable. Use an Expo dev build with react-native-ble-plx.');
  }
}

export async function scanUsbPrinters(): Promise<PrinterDevice[]> {
  const { USBPrinter } = await getThermal();
  await USBPrinter.init();
  const list = await USBPrinter.getDeviceList();
  return (list || []).map((d: any) => ({
    id: `usb:${d.vendor_id}:${d.product_id}`,
    name: d.device_name || `USB ${d.vendor_id}:${d.product_id}`,
    kind: 'usb',
    vendorId: String(d.vendor_id),
    productId: String(d.product_id),
    raw: d,
  }));
}

export async function scanClassicBluetoothPrinters(): Promise<PrinterDevice[]> {
  const { BLEPrinter } = await getThermal();
  await BLEPrinter.init();
  const list = await BLEPrinter.getDeviceList();
  return (list || []).map((d: any) => ({
    id: `bt:${d.inner_mac_address}`,
    name: d.device_name || d.inner_mac_address,
    kind: 'bluetooth',
    address: d.inner_mac_address,
    raw: d,
  }));
}

export async function scanBleGattPrinters(timeoutMs = 6000): Promise<PrinterDevice[]> {
  const manager = await getBleManager();
  const found = new Map<string, PrinterDevice>();
  return await new Promise<PrinterDevice[]>((resolve, reject) => {
    const timer = setTimeout(() => {
      manager.stopDeviceScan();
      resolve(Array.from(found.values()));
    }, timeoutMs);
    manager.startDeviceScan(null, { allowDuplicates: false }, (error: any, device: any) => {
      if (error) {
        clearTimeout(timer);
        manager.stopDeviceScan();
        reject(error);
        return;
      }
      if (!device?.id) return;
      const name = device.name || device.localName || `BLE ${device.id.slice(0, 8)}`;
      found.set(device.id, { id: `ble:${device.id}`, name, kind: 'ble-gatt', address: device.id, raw: device });
    });
  });
}

export async function connectPrinter(config: PrinterConfig): Promise<string> {
  if (config.mode === 'system') return 'System print dialog';
  if (config.mode === 'network') {
    const host = config.networkHost.trim();
    const port = Number(config.networkPort || 9100);
    if (!host) throw new Error('Enter printer IP/host.');
    const { NetPrinter } = await getThermal();
    await NetPrinter.init();
    await NetPrinter.connectPrinter(host, port);
    return `Network ${host}:${port}`;
  }
  if (config.mode === 'usb') {
    if (!config.selectedDevice?.vendorId || !config.selectedDevice?.productId) throw new Error('Select a USB printer.');
    const { USBPrinter } = await getThermal();
    await USBPrinter.init();
    await USBPrinter.connectPrinter(config.selectedDevice.vendorId, config.selectedDevice.productId);
    return config.selectedDevice.name;
  }
  if (config.mode === 'bluetooth' && config.bluetoothKind === 'classic') {
    if (!config.selectedDevice?.address) throw new Error('Select a Bluetooth printer.');
    const { BLEPrinter } = await getThermal();
    await BLEPrinter.init();
    await BLEPrinter.connectPrinter(config.selectedDevice.address);
    return config.selectedDevice.name;
  }
  if (config.mode === 'bluetooth' && config.bluetoothKind === 'ble') {
    if (!config.selectedDevice?.address) throw new Error('Select a BLE printer.');
    const manager = await getBleManager();
    const device = await manager.connectToDevice(config.selectedDevice.address, { timeout: 10000 });
    await device.discoverAllServicesAndCharacteristics();
    config.selectedDevice.raw = device;
    return device.name || config.selectedDevice.name;
  }
  throw new Error('Unsupported printer configuration.');
}

async function printBleGatt(bytes: Uint8Array, device: any) {
  const services = await device.services();
  let writeChar: any = null;
  for (const svc of services) {
    const chars = await device.characteristicsForService(svc.uuid);
    writeChar = chars.find((c: any) => c.isWritableWithoutResponse) || chars.find((c: any) => c.isWritableWithResponse);
    if (writeChar) break;
  }
  if (!writeChar) throw new Error('No writable BLE characteristic found on printer.');
  const chunk = 180;
  for (let i = 0; i < bytes.length; i += chunk) {
    const slice = bytes.slice(i, i + chunk);
    const base64 = Buffer.from(slice).toString('base64');
    if (writeChar.isWritableWithoutResponse) await writeChar.writeWithoutResponse(base64);
    else await writeChar.writeWithResponse(base64);
  }
}

export async function printSale(sale: SaleRecord, storeName: string, config: PrinterConfig) {
  const text = receiptText(sale, storeName, config.paperWidth);
  const bytes = buildReceiptEscPos(sale, storeName, config.paperWidth);

  if (config.mode === 'system') {
    const Print = await import('expo-print');
    const rows = sale.lines.map((l) => `<tr><td>${l.name} x${l.quantity}</td><td style="text-align:right">${formatNaira(l.unitPrice * l.quantity)}</td></tr>`).join('');
    const html = `<html><body style="font-family:monospace;padding:16px"><h2 style="text-align:center">${storeName}</h2><p style="text-align:center">Ticket ${sale.id}<br/>${sale.date} ${sale.time}</p><hr/><table style="width:100%">${rows}</table><hr/><table style="width:100%"><tr><td><b>TOTAL</b></td><td style="text-align:right"><b>${formatNaira(sale.total)}</b></td></tr></table><p style="text-align:center">${sale.tender} · ${sale.status}</p></body></html>`;
    await Print.printAsync({ html });
    return;
  }

  if (config.mode === 'network') {
    const host = config.networkHost.trim();
    const port = Number(config.networkPort || 9100);
    if (!host) throw new Error('Enter printer IP/host.');
    const { NetPrinter } = await getThermal();
    await NetPrinter.init();
    try { await NetPrinter.connectPrinter(host, port); } catch {}
    NetPrinter.printBill(text, { beep: false, cut: false });
    return;
  }

  if (config.mode === 'usb') {
    if (!config.selectedDevice?.vendorId || !config.selectedDevice?.productId) throw new Error('Select and connect a USB printer.');
    const { USBPrinter } = await getThermal();
    await USBPrinter.init();
    await USBPrinter.connectPrinter(config.selectedDevice.vendorId, config.selectedDevice.productId);
    USBPrinter.printBill(text, { beep: false, cut: false });
    return;
  }

  if (config.mode === 'bluetooth' && config.bluetoothKind === 'classic') {
    if (!config.selectedDevice?.address) throw new Error('Select and connect a Bluetooth printer.');
    const { BLEPrinter } = await getThermal();
    await BLEPrinter.init();
    await BLEPrinter.connectPrinter(config.selectedDevice.address);
    BLEPrinter.printBill(text, { beep: false, cut: false });
    return;
  }

  if (config.mode === 'bluetooth' && config.bluetoothKind === 'ble') {
    const d = config.selectedDevice?.raw;
    if (!d) throw new Error('Connect a BLE printer first.');
    await printBleGatt(bytes, d);
    return;
  }

  throw new Error('Unsupported printer configuration.');
}

export async function disconnectPrinter(config: PrinterConfig) {
  try {
    if (config.mode === 'network') { const { NetPrinter } = await getThermal(); await NetPrinter.closeConn(); }
    if (config.mode === 'usb') { const { USBPrinter } = await getThermal(); await USBPrinter.closeConn(); }
    if (config.mode === 'bluetooth' && config.bluetoothKind === 'classic') { const { BLEPrinter } = await getThermal(); await BLEPrinter.closeConn(); }
    if (config.mode === 'bluetooth' && config.bluetoothKind === 'ble' && config.selectedDevice?.address) {
      const manager = await getBleManager();
      await manager.cancelDeviceConnection(config.selectedDevice.address).catch(() => {});
    }
  } catch {}
}

export function printerSupportNote() {
  if (Platform.OS === 'web') return 'Native USB/Bluetooth thermal printing requires a mobile dev build.';
  return 'USB/Bluetooth classic/Network thermal printing requires an Expo dev build (not Expo Go).';
}
