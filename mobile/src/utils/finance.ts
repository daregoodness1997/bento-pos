import type { BentoData, Delivery, SaleRecord, VendorPayment } from '@/types/store';
import { dateKey } from '@/store/seed';

export const roundMoney = (value: number) => Math.round(value * 100) / 100;
const safeQuantity = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0);
export const saleCost = (sale: SaleRecord) => sale.lines.reduce((sum, line) => sum + (line.cost || 0) * line.quantity, 0);
export const saleOutstanding = (sale: SaleRecord) => Math.max(0, sale.total - sale.amountPaid);

export interface DeliveryAllocation { delivery: Delivery; allocated: number; balance: number; }
export const allocationForVendor = (vendorId: string, deliveries: Delivery[], payments: VendorPayment[]): DeliveryAllocation[] => {
  const rows = deliveries.filter((d) => d.vendorId === vendorId)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
    .map((delivery) => {
      const total = delivery.quantity * delivery.cost;
      return { delivery, allocated: delivery.amountPaid, balance: Math.max(0, roundMoney(total - delivery.amountPaid)) };
    });
  payments.filter((p) => p.vendorId === vendorId)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
    .forEach((payment) => {
      let remaining = payment.amount;
      rows.forEach((row) => {
        if (remaining <= 0) return;
        const applied = Math.min(row.balance, remaining);
        row.allocated += applied;
        row.balance = roundMoney(row.balance - applied);
        remaining = roundMoney(remaining - applied);
      });
    });
  return rows;
};

export const vendorBalance = (rows: DeliveryAllocation[]) => roundMoney(rows.reduce((sum, row) => sum + row.balance, 0));
export const vendorOverdue = (rows: DeliveryAllocation[]) => {
  const today = dateKey();
  return roundMoney(rows.reduce((sum, row) => (row.delivery.payByDate && row.delivery.payByDate < today ? sum + row.balance : sum), 0));
};

export const stockLevels = (data: BentoData): Record<string, number> => {
  const levels: Record<string, number> = {};
  data.inventory.forEach((item) => { levels[item.id] = item.openingStock; });
  data.deliveries.forEach((d) => { if (d.inventoryItemId && levels[d.inventoryItemId] !== undefined) levels[d.inventoryItemId] += d.quantity; });
  data.sales.forEach((sale) => {
    if (sale.status === 'Refunded') return;
    sale.lines.forEach((line) => {
      const menuItem = data.menu.find((item) => item.id === line.itemId);
      const recipe = line.recipe ?? menuItem?.recipe ?? [];
      recipe.forEach((part) => {
        const consumed = safeQuantity(part.quantity) * safeQuantity(line.quantity);
        if (levels[part.itemId] !== undefined && consumed > 0) levels[part.itemId] -= consumed;
      });
    });
  });
  data.losses.forEach((loss) => { if (levels[loss.itemId] !== undefined) levels[loss.itemId] += loss.type === 'Loss' ? -loss.quantity : loss.quantity; });
  data.stockCounts.forEach((count) => { if (levels[count.itemId] !== undefined) levels[count.itemId] += count.difference; });
  Object.keys(levels).forEach((key) => { levels[key] = roundMoney(levels[key]); });
  return levels;
};
