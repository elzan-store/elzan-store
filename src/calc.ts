// Semua rumus uang ada di sini supaya konsisten di seluruh aplikasi.
import type { Customer, Expense, Order, OrderStatus, Payment } from './types';
import { normalizePhone } from './contacts';

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

export const goodsTotal = (o: Order) =>
  sum(o.services.flatMap((s) => s.items.map((i) => i.qty * i.price)));

/** Pendapatan Jasa = Ongkir + Biaya Jasa + Pendapatan Tambahan - Diskon */
export const serviceRevenue = (o: Order) =>
  o.deliveryFee +
  sum(o.services.map((s) => s.serviceFee)) +
  sum(o.extraFees.map((f) => f.amount)) -
  o.discount;

export const orderTotal = (o: Order) => goodsTotal(o) + serviceRevenue(o);

export const netPaid = (orderId: string, payments: Payment[]) =>
  sum(payments.filter((p) => p.orderId === orderId)
    .map((p) => (p.kind === 'refund' ? -p.amount : p.amount)));

export const remaining = (o: Order, payments: Payment[]) =>
  o.status === 'dibatalkan' ? 0 : Math.max(0, orderTotal(o) - netPaid(o.id, payments));

export function sameDay(a: number, b: number): boolean {
  return new Date(a).toDateString() === new Date(b).toDateString();
}

export function dashboardStats(
  data: { orders: Order[]; payments: Payment[]; expenses: Expense[] },
  now: number,
) {
  const { orders, payments, expenses } = data;
  // pendapatan dihitung pada hari order SELESAI; order batal tidak ikut
  const revenue = sum(orders
    .filter((o) => o.status === 'selesai' && o.completedAt !== undefined && sameDay(o.completedAt, now))
    .map(serviceRevenue));
  const expense = sum(expenses.filter((e) => sameDay(e.at, now)).map((e) => e.amount));
  const valid = orders.filter((o) => o.status !== 'dibatalkan');
  const running = valid.filter((o) => o.status !== 'selesai');

  return {
    revenue,
    expense,
    profit: revenue - expense,
    ordersToday: valid.filter((o) => sameDay(o.createdAt, now)).length,
    waiting: running.filter((o) => o.status === 'menunggu').length,
    processing: running.filter((o) => o.status !== 'menunggu').length,
    unpaid: valid.filter((o) => remaining(o, payments) > 0).length,
    // uang yang sudah diterima untuk order yang belum selesai
    advance: sum(running.map((o) => Math.max(0, netPaid(o.id, payments)))),
    // uang pelanggan untuk belanja yang belum dipertanggungjawabkan.
    // Order batal yang uangnya belum dikembalikan ikut dihitung penuh.
    heldFunds: sum(orders.filter((o) => !o.goodsSettledAt).map((o) => {
      const paid = Math.max(0, netPaid(o.id, payments));
      return o.status === 'dibatalkan' ? paid : Math.min(paid, goodsTotal(o));
    })),
  };
}

export function applyStatus(o: Order, status: OrderStatus, now: number): Order {
  if (o.status === status) return o;
  return {
    ...o,
    status,
    statusHistory: [...o.statusHistory, { status, at: now }],
    updatedAt: now,
    completedAt: status === 'selesai' ? now : undefined,
  };
}

/** Order milik pelanggan. Order lama tanpa tautan dicocokkan lewat nomor WhatsApp. */
export function customerSummary(c: Customer, orders: Order[], payments: Payment[]) {
  const phone = normalizePhone(c.whatsapp);
  const own = orders
    .filter((o) => (o.customerId ? o.customerId === c.id : !!phone && normalizePhone(o.whatsapp) === phone))
    .sort((a, b) => b.createdAt - a.createdAt);
  const valid = own.filter((o) => o.status !== 'dibatalkan');
  return {
    orders: own,
    count: valid.length,
    total: sum(valid.map(orderTotal)),
    debt: sum(valid.map((o) => remaining(o, payments))),
  };
}

export const rupiah = (n: number) =>
  (n < 0 ? '-' : '') + 'Rp' + Math.abs(Math.round(n)).toLocaleString('id-ID');
