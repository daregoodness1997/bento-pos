import '@testing-library/jest-dom';
import { TextDecoder } from 'util';
import { render, screen } from '@testing-library/react';

import type { SaleRecord } from '../types/store';
import ReceiptPrint from '../components/ReceiptPrint';
import { buildEscPosReceipt } from '../utils/escpos';

const order: SaleRecord = {
  id: '#1001',
  date: '2026-01-01',
  time: '12:00',
  createdAt: '2026-01-01T12:00:00.000Z',
  channel: 'Counter',
  department: 'Restaurant',
  orderType: 'Dine in',
  tender: 'Cash',
  status: 'Paid',
  staffId: 'user-1',
  items: 'Test × 1',
  lines: [{ name: 'Test', quantity: 1, unitPrice: 1000, cost: 500 }],
  subtotal: 1000,
  vat: 75,
  total: 1075,
  amountPaid: 1075,
};
const storeName = 'My Restaurant';
const terminalId = 'Terminal 7';

describe('receipt branding', () => {
  it('uses the configured store name on the printed receipt', () => {
    render(
      <ReceiptPrint
        receipt={order}
        storeName={storeName}
        terminalId={terminalId}
      />,
    );

    expect(screen.getAllByText(storeName)).toHaveLength(2);
    expect(screen.getAllByText(`Main counter · ${terminalId}`)).toHaveLength(2);
  });

  it('uses the configured store name on the thermal receipt', () => {
    const bytes = buildEscPosReceipt(order, 'customer', storeName, terminalId);
    const text = new TextDecoder().decode(Uint8Array.from(bytes));

    expect(text).toContain(storeName.toUpperCase());
    expect(text).toContain(`Main counter · ${terminalId}`);
  });
});
