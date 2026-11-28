import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

import type { BentoData } from '../types/store';
import Stock from '../pages/Stock';

const baseData = (): BentoData => ({
  version: 1,
  settings: {
    departments: ['Restaurant', 'Bar', 'Snooker', 'Viewing'],
    storeName: 'Test',
    terminalId: 'T1',
    receiptFooter: '',
    showLogo: false,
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
    setupComplete: true,
  },
  users: [
    {
      id: 'u1',
      name: 'Owner',
      email: 'o@t.com',
      password: 'p',
      role: 'Owner',
      pin: '1234',
      initials: 'O',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  sessionUserId: 'u1',
  locked: false,
  customers: [],
  vendors: [],
  deliveries: [],
  vendorPayments: [],
  inventory: [
    {
      id: 'inv1',
      name: 'Item',
      category: 'Restaurant',
      unit: 'kg',
      openingStock: 10,
      cost: 100,
      reorderLevel: 2,
      targetLevel: 20,
    },
  ],
  menu: [],
  sales: [],
  debtPayments: [],
  expenses: [],
  losses: [],
  stockCounts: [],
  dayCloses: [],
  auditEvents: [],
});

let mockStore: {
  data: BentoData;
  currentUser: BentoData['users'][number] | null;
  can: () => boolean;
  [key: string]: unknown;
};

jest.mock('layouts', () => ({
  DashboardLayout: ({
    children,
    sidePanel,
  }: {
    children: React.ReactNode;
    sidePanel?: React.ReactNode;
  }) => (
    <div>
      {children}
      {sidePanel}
    </div>
  ),
}));

jest.mock('context', () => ({
  useConfirm: () => jest.fn(async () => true),
  useStore: () => mockStore,
}));

describe('Stock quick actions', () => {
  beforeEach(() => {
    const data = baseData();
    mockStore = {
      data,
      currentUser: data.users[0],
      can: () => true,
      addDelivery: jest.fn(),
      updateDelivery: jest.fn(),
      deleteDelivery: jest.fn(),
      addStockCount: jest.fn(),
      updateStockCount: jest.fn(),
      deleteStockCount: jest.fn(),
      addLoss: jest.fn(),
      updateLoss: jest.fn(),
      deleteLoss: jest.fn(),
      addInventoryItem: jest.fn(),
      updateInventoryItem: jest.fn(),
      deleteInventoryItem: jest.fn(),
    };
  });

  it.each([
    ['Buy', 'Record delivery', 'Delivery'],
    ['Count', 'Record stock count', 'Stock count'],
    ['Loss', 'Record loss or gain', 'Loss or gain'],
  ])('opens %s in a side panel', (button, title, label) => {
    render(<Stock />);

    fireEvent.click(screen.getAllByRole('button', { name: button })[0]);

    expect(screen.getByRole('complementary', { name: label })).toBeVisible();
    expect(screen.getByText(title)).toBeVisible();
  });
});
