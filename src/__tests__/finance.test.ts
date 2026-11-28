import type { BentoData, RecipeLine, SaleRecord } from 'types/store';
import { dateKey } from 'store/seed';
import {
  allocationForVendor,
  dailyReport,
  stockLevels,
  vendorBalance,
  vendorOverdue,
} from 'utils/finance';
import { buildCsv } from 'utils/exportCsv';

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
    creditEnabled: true,
    vatEnabled: true,
    vatRate: 0.075,
    openingCash: 85000,
    openingBank: 420000,
    openingCustomerDebts: 18500,
    openingVendorDebts: 96000,
    setupComplete: true,
  },
  users: [
    {
      id: 'user-owner',
      name: 'Owner',
      email: 'owner@test.com',
      password: 'pass',
      role: 'Owner',
      pin: '1234',
      initials: 'O',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'user-cashier',
      name: 'Cashier',
      email: 'cashier@test.com',
      password: 'pass',
      role: 'Cashier',
      pin: '1234',
      initials: 'C',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  sessionUserId: null,
  locked: false,
  customers: [],
  vendors: [
    {
      id: 'vendor-1',
      name: 'V1',
      phone: '',
      supplies: '',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  deliveries: [
    {
      id: 'del-1',
      vendorId: 'vendor-1',
      date: '2026-01-01',
      item: 'Rice',
      quantity: 10,
      cost: 1000,
      amountPaid: 6000,
      invoice: '',
      staffId: 'user-owner',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'del-2',
      vendorId: 'vendor-1',
      date: '2026-01-02',
      item: 'Beans',
      quantity: 10,
      cost: 800,
      amountPaid: 0,
      invoice: '',
      staffId: 'user-owner',
      createdAt: '2026-01-02T00:00:00.000Z',
    },
  ],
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

describe('vendor allocations', () => {
  it('clears old deliveries first and reports overdue balances', () => {
    const data = baseData();
    const rows = allocationForVendor(
      'vendor-1',
      data.deliveries,
      data.vendorPayments,
    );

    expect(rows).toHaveLength(2);
    expect(rows[0].delivery.id).toBe('del-1');
    expect(rows[0].balance).toBe(4000);
    expect(rows[1].balance).toBe(8000);
    expect(vendorBalance(rows)).toBe(12000);
    expect(vendorOverdue(rows)).toBe(0);
  });
});

describe('stock levels', () => {
  const fixture = (): BentoData => {
    const data = baseData();
    data.inventory = [
      {
        id: 'inv-test',
        name: 'Test item',
        category: 'Restaurant',
        unit: 'piece',
        openingStock: 10,
        cost: 100,
        reorderLevel: 3,
        targetLevel: 20,
      },
    ];
    data.menu = [
      {
        id: 'menu-test',
        name: 'Test dish',
        price: 500,
        category: 'Restaurant',
        prepTime: 1,
        tone: 'signal',
        recipe: [{ itemId: 'inv-test', quantity: 2 }],
      },
    ];
    return data;
  };

  const saleWith = (
    status: SaleRecord['status'],
    recipe?: RecipeLine[],
  ): SaleRecord => ({
    id: '#1',
    date: dateKey(),
    time: '12:00',
    createdAt: new Date().toISOString(),
    channel: 'Counter',
    department: 'Restaurant',
    orderType: 'Dine in',
    tender: 'Cash',
    status,
    staffId: 'user-owner',
    items: 'Test dish × 1',
    lines: [
      {
        name: 'Test dish',
        quantity: 1,
        unitPrice: 500,
        cost: 200,
        itemId: 'menu-test',
        recipe,
      },
    ],
    subtotal: 500,
    vat: 38,
    total: 538,
    amountPaid: 538,
  });

  it('includes deliveries, recipe use, losses and counts', () => {
    const data = fixture();
    expect(stockLevels(data)['inv-test']).toBe(10);

    data.sales.push(saleWith('Paid'));
    expect(stockLevels(data)['inv-test']).toBe(8);

    data.losses.push({
      id: 'loss-test',
      date: dateKey(),
      itemId: 'inv-test',
      itemName: 'Test item',
      quantity: 2,
      type: 'Loss',
      reason: 'Spoiled',
      value: 200,
      staffId: 'user-owner',
      createdAt: new Date().toISOString(),
    });
    expect(stockLevels(data)['inv-test']).toBe(6);

    data.stockCounts.push({
      id: 'count-test',
      date: dateKey(),
      itemId: 'inv-test',
      itemName: 'Test item',
      previous: 6,
      counted: 7,
      difference: 1,
      value: 100,
      staffId: 'user-owner',
      createdAt: new Date().toISOString(),
    });
    expect(stockLevels(data)['inv-test']).toBe(7);
  });

  it('ignores refunded sales', () => {
    const data = fixture();
    data.sales.push(saleWith('Refunded'));

    expect(stockLevels(data)['inv-test']).toBe(10);
  });

  it('uses the recipe recorded on the sale', () => {
    const data = fixture();
    data.sales.push(saleWith('Paid', [{ itemId: 'inv-test', quantity: 3 }]));
    data.menu[0].recipe = [{ itemId: 'inv-test', quantity: 9 }];

    expect(stockLevels(data)['inv-test']).toBe(7);
  });
});

describe('daily report', () => {
  const saleWith = (status: SaleRecord['status']): SaleRecord => ({
    id: '#1',
    date: dateKey(),
    time: '12:00',
    createdAt: new Date().toISOString(),
    channel: 'Counter',
    department: 'Restaurant',
    orderType: 'Dine in',
    tender: 'Cash',
    status,
    staffId: 'user-owner',
    items: 'Test dish × 1',
    lines: [{ name: 'Test dish', quantity: 1, unitPrice: 500, cost: 200 }],
    subtotal: 500,
    vat: 38,
    total: 538,
    amountPaid: 538,
  });

  it('summarises sales and cash movement', () => {
    const data = baseData();
    const today = dateKey();
    data.sales = [
      {
        ...saleWith('Paid'),
        id: '#1',
        date: today,
        staffId: 'user-owner',
        tender: 'Cash',
        total: 538,
        amountPaid: 538,
      },
      {
        ...saleWith('Paid'),
        id: '#2',
        date: today,
        staffId: 'user-cashier',
        tender: 'Credit',
        status: 'Credit',
        total: 1075,
        amountPaid: 0,
      },
    ];
    data.expenses = [
      {
        id: 'e1',
        date: today,
        category: 'Utilities',
        description: 'Power',
        amount: 12000,
        method: 'Cash',
        staffId: 'user-owner',
        createdAt: new Date().toISOString(),
      },
    ];
    const report = dailyReport(data, today);

    expect(report.orderCount).toBe(2);
    expect(report.totalSales).toBe(1613);
    expect(report.cashSales).toBe(538);
    expect(report.creditOutstanding).toBe(1075);
    expect(report.expenses).toBe(12000);
    expect(report.expectedCash).toBe(73538);
  });

  it('restricts cashier reports to their own sales', () => {
    const data = baseData();
    const today = dateKey();
    data.sales = [
      { ...saleWith('Paid'), id: '#1', date: today, staffId: 'user-owner' },
      { ...saleWith('Paid'), id: '#2', date: today, staffId: 'user-cashier' },
    ];
    data.expenses = [
      {
        id: 'e1',
        date: today,
        category: 'Utilities',
        description: 'Power',
        amount: 100,
        method: 'Cash',
        staffId: 'user-owner',
        createdAt: new Date().toISOString(),
      },
    ];
    const report = dailyReport(data, today, 'user-cashier');
    expect(report.orderCount).toBe(1);
    expect(report.byStaff).toHaveLength(1);
    expect(report.expenses).toBe(0);
  });
});

describe('csv export', () => {
  it('includes every record section', () => {
    const csv = buildCsv(baseData());
    [
      'Sales',
      'Vendors',
      'Deliveries',
      'Vendor payments',
      'Customers',
      'Debt payments',
      'Inventory',
      'Menu',
      'Expenses',
      'Losses and gains',
      'Stock counts',
      'Day close',
      'Activity log',
    ].forEach((section) => expect(csv).toContain(`"${section}"`));
  });
});
