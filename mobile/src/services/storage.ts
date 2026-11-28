import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createSeedData,
  DATA_VERSION,
  DEFAULT_DEPARTMENTS,
} from '@/store/seed';
import type { BentoData } from '@/types/store';

const STORAGE_KEY = 'bentopos:data';
const SYNC_KEY = 'bentopos:sync';

export interface SyncState {
  lastSyncedAt: string | null;
  pendingChanges: number;
  online: boolean;
  remoteEndpoint: string | null;
}

export const defaultSyncState = (): SyncState => ({
  lastSyncedAt: null,
  pendingChanges: 0,
  online: false,
  remoteEndpoint: null,
});

function normalizeDepartments(value: unknown): string[] {
  if (!Array.isArray(value)) return [...DEFAULT_DEPARTMENTS];
  const departments = Array.from(
    new Set(
      value
        .filter(
          (department): department is string => typeof department === 'string',
        )
        .map((department) => department.trim())
        .filter(Boolean),
    ),
  );
  return departments.length > 0 ? departments : [...DEFAULT_DEPARTMENTS];
}

function normalizeData(input: unknown): BentoData {
  const seed = createSeedData();
  if (!input || typeof input !== 'object') return seed;
  const raw = input as Partial<BentoData>;
  return {
    ...seed,
    ...raw,
    settings: {
      ...seed.settings,
      ...(raw.settings ?? {}),
      departments: normalizeDepartments(raw.settings?.departments),
      setupComplete:
        raw.settings && 'setupComplete' in raw.settings
          ? Boolean(raw.settings.setupComplete)
          : raw.users && raw.users.length > 0 ? true : false,
    },
    users: Array.isArray(raw.users) ? raw.users : seed.users,
    customers: Array.isArray(raw.customers) ? raw.customers : seed.customers,
    vendors: Array.isArray(raw.vendors) ? raw.vendors : seed.vendors,
    deliveries: Array.isArray(raw.deliveries) ? raw.deliveries : seed.deliveries,
    vendorPayments: Array.isArray(raw.vendorPayments) ? raw.vendorPayments : seed.vendorPayments,
    inventory: Array.isArray(raw.inventory) ? raw.inventory : seed.inventory,
    menu: Array.isArray(raw.menu) ? raw.menu : seed.menu,
    sales: Array.isArray(raw.sales) ? raw.sales : seed.sales,
    debtPayments: Array.isArray(raw.debtPayments) ? raw.debtPayments : seed.debtPayments,
    expenses: Array.isArray(raw.expenses) ? raw.expenses : seed.expenses,
    losses: Array.isArray(raw.losses) ? raw.losses : seed.losses,
    stockCounts: Array.isArray(raw.stockCounts) ? raw.stockCounts : seed.stockCounts,
    dayCloses: Array.isArray(raw.dayCloses) ? raw.dayCloses : seed.dayCloses,
    auditEvents: Array.isArray(raw.auditEvents) ? raw.auditEvents : seed.auditEvents,
    version: DATA_VERSION,
  };
}

export async function loadData(): Promise<BentoData> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return createSeedData();
  try {
    return normalizeData(JSON.parse(raw));
  } catch {
    return createSeedData();
  }
}

export async function saveData(data: BentoData): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ ...data, version: DATA_VERSION }));
}

export async function loadSyncState(): Promise<SyncState> {
  const raw = await AsyncStorage.getItem(SYNC_KEY);
  if (!raw) return defaultSyncState();
  try {
    return { ...defaultSyncState(), ...JSON.parse(raw) };
  } catch {
    return defaultSyncState();
  }
}

export async function saveSyncState(state: SyncState): Promise<void> {
  await AsyncStorage.setItem(SYNC_KEY, JSON.stringify(state));
}
