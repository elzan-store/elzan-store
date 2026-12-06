// Pemeriksaan mandiri. Memakai database TERPISAH yang langsung dihapus sesudahnya.
import { DEFAULT_SETTINGS, formatOrderNumber } from './db';
import { autoFee, buildOrder, emptyDraft, newService, validate } from './order-form';
import { applyStatus, customerSummary, dashboardStats } from './calc';
import { normalizePhone, parseMenu } from './contacts';
import type { Order } from './types';

export interface TestResult { name: string; ok: boolean; detail?: string }

const TEST_DB = 'elzan-store-uji';

function testStorage(): Promise<void> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(TEST_DB, 1);
    open.onupgradeneeded = () => {
      open.result.createObjectStore('o', { keyPath: 'id' })
        .createIndex('number', 'number', { unique: true });
    };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const finish = (error?: Error) => {
        db.close();
        indexedDB.deleteDatabase(TEST_DB);
        if (error) reject(error); else resolve();
      };
      const first = db.transaction('o', 'readwrite');
      first.objectStore('o').put({ id: 'a', number: 'EZ-00001' });
      first.onabort = () => finish(new Error('gagal menulis'));
      first.oncomplete = () => {
        const second = db.transaction('o', 'readwrite');
        second.objectStore('o').add({ id: 'b', number: 'EZ-00001' });
        second.oncomplete = () => finish(new Error('nomor ganda lolos'));
        second.onabort = () => finish();
      };
    };
  });
}

export async function runSelfTest(): Promise<TestResult[]> {
  const results: TestResult[] = [];
  const check = (name: string, ok: boolean, detail?: string) => results.push({ name, ok, detail });

  try {
    await testStorage();
    check('Database bisa menyimpan dan menolak nomor ganda', true);
  } catch (e) {
    check('Database', false, e instanceof Error ? e.message : 'tidak diketahui');
  }

  check('Format nomor order EZ-00001', formatOrderNumber('EZ-', 1) === 'EZ-00001');

  const now = Date.now();
  const order = (id: string, status: Order['status']): Order => ({
    id, number: id, customerName: 'Uji', whatsapp: '', address: '', notes: '',
    services: [{
      id: 's', type: 'beli_makanan', name: 'Uji', outlet: '', notes: '', serviceFee: 3000,
      items: [{ id: 'i', name: 'Uji', qty: 2, price: 10000 }],
    }],
    distanceKm: 0, deliveryFee: 7000, extraFees: [], discount: 0,
    status, statusHistory: [], createdAt: now, updatedAt: now,
    completedAt: status === 'selesai' ? now : undefined,
  });
  const s = dashboardStats({
    orders: [order('1', 'selesai'), order('2', 'dibatalkan'), order('3', 'diproses')],
    payments: [{ id: 'p', orderId: '3', kind: 'bayar', method: 'tunai', isDp: true, amount: 15000, at: now, note: '' }],
    expenses: [{ id: 'e', category: 'bensin', amount: 4000, note: '', at: now }],
  }, now);

  check('Uang belanja tidak dihitung sebagai pendapatan', s.revenue === 10000);
  check('Laba = pendapatan jasa - pengeluaran', s.profit === 6000);
  check('Order batal tidak dihitung', s.ordersToday === 2);
  check('Uang muka dan dana titipan', s.advance === 15000 && s.heldFunds === 15000);
  check('Jumlah belum lunas', s.unpaid === 2);

  const tariff = { ...DEFAULT_SETTINGS, baseFare: 5000, perKmFare: 2000 };
  check('Ongkir otomatis 2,5 km', autoFee('2,5', tariff) === 10000);
  const draft = {
    ...emptyDraft(), customerName: 'Uji', distance: '2,5', editedFee: '12000',
    services: [newService('beli_makanan', 3000), newService('beli_minuman', 2000), newService('kirim_paket', 4000)],
  };
  const built = buildOrder(draft, tariff, now);
  check('Tiga layanan dan ongkir diubah manual',
    validate(draft, tariff).length === 0 && built.services.length === 3 && built.deliveryFee === 12000);

  const done = applyStatus(order('4', 'diproses'), 'selesai', now);
  const cancelled = applyStatus(done, 'dibatalkan', now);
  check('Status menyimpan waktu',
    done.completedAt === now && cancelled.completedAt === undefined && cancelled.statusHistory.length === 2);
  const summary = customerSummary(
    { id: 'c', name: 'Uji', whatsapp: '0812-3456-7890', address: '', notes: '', createdAt: now },
    [{ ...order('5', 'selesai'), customerId: 'c' },
      { ...order('6', 'dibatalkan'), customerId: 'c' },
      { ...order('7', 'menunggu'), whatsapp: '+62 812 3456 7890' }],
    [],
  );
  check('Total dan piutang pelanggan', summary.count === 2 && summary.total === 60000 && summary.debt === 60000);
  check('Nomor 08 dan +62 dianggap sama', normalizePhone('081234567890') === normalizePhone('+62 812-3456-7890'));
  const menu = parseMenu('Seblak = 12.000\nEs teh=3000\n\nsalah');
  check('Daftar menu outlet terbaca', menu.items.length === 2 && menu.items[0].price === 12000 && menu.bad.length === 1);

  return results;
}
