import type { AppSettings, AppUser, BentoData, Department } from 'types/store';

export const DATA_VERSION = 1;

export const DEFAULT_DEPARTMENTS: Department[] = [
  'Restaurant',
  'Bar',
  'Snooker',
  'Viewing',
];

export const normalizeDepartments = (value: unknown): Department[] => {
  if (!Array.isArray(value)) {
    return [...DEFAULT_DEPARTMENTS];
  }
  const departments = value
    .filter((entry): entry is string => typeof entry === 'string')
    .map((entry) => entry.trim())
    .filter(Boolean);
  const unique = [...new Set(departments)];
  return unique.length > 0 ? unique : [...DEFAULT_DEPARTMENTS];
};

export const dateKey = (date: Date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;

export const DEFAULT_SETTINGS: AppSettings = {
  departments: [...DEFAULT_DEPARTMENTS],
  storeName: 'BentoPOS',
  terminalId: 'Register 1',
  receiptFooter: 'Thank you for your business.',
  showLogo: true,
  cashEnabled: true,
  transferEnabled: true,
  posEnabled: true,
  creditEnabled: false,
  vatEnabled: false,
  vatRate: 0.075,
  openingCash: 0,
  openingBank: 0,
  openingCustomerDebts: 0,
  openingVendorDebts: 0,
  setupComplete: false,
};

export const DEFAULT_USERS: AppUser[] = [];

export const createSeedData = (): BentoData => ({
  version: DATA_VERSION,
  settings: {
    ...DEFAULT_SETTINGS,
    departments: [...DEFAULT_DEPARTMENTS],
  },
  users: DEFAULT_USERS.map((user) => ({ ...user })),
  sessionUserId: null,
  locked: false,
  customers: [],
  vendors: [],
  deliveries: [],
  vendorPayments: [],
  inventory: [],
  menu: [],
  sales: [],
  debtPayments: [],
  expenses: [],
  losses: [],
  stockCounts: [],
  dayCloses: [],
  auditEvents: [],
});
