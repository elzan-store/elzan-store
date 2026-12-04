// Lapisan database IndexedDB. Semua data disimpan di HP ini saja.
import type { Order, Payment, Expense, Settings } from './types';

const DB_NAME = 'elzan-store';
const DB_VERSION = 1;

export type StoreName =
  | 'orders' | 'payments' | 'expenses' | 'customers' | 'outlets' | 'settings' | 'counters';

export const DEFAULT_SETTINGS: Settings = {
  id: 'utama',
  businessName: 'ELZAN STORE',
  businessWhatsapp: '',
  businessAddress: '',
  baseFare: 0,
  perKmFare: 0,
  defaultServiceFee: 0,
  orderPrefix: 'EZ-',
};

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (!('indexedDB' in globalThis)) {
      reject(new Error('Browser ini tidak mendukung penyimpanan lokal.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      const orders = db.createObjectStore('orders', { keyPath: 'id' });
      orders.createIndex('number', 'number', { unique: true }); // mencegah nomor ganda
      orders.createIndex('createdAt', 'createdAt');
      const payments = db.createObjectStore('payments', { keyPath: 'id' });
      payments.createIndex('orderId', 'orderId');
      const expenses = db.createObjectStore('expenses', { keyPath: 'id' });
      expenses.createIndex('at', 'at');
      db.createObjectStore('customers', { keyPath: 'id' });
      db.createObjectStore('outlets', { keyPath: 'id' });
      db.createObjectStore('settings', { keyPath: 'id' });
      db.createObjectStore('counters', { keyPath: 'id' });
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => { db.close(); dbPromise = null; };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('Tutup tab ELZAN STORE yang lain, lalu coba lagi.'));
  });
  // kalau gagal, izinkan dicoba ulang
  dbPromise.catch(() => { dbPromise = null; });
  return dbPromise;
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error('Penyimpanan dibatalkan.'));
  });
}

export async function getAll<T>(store: StoreName): Promise<T[]> {
  const db = await openDb();
  const tx = db.transaction(store, 'readonly');
  const req = tx.objectStore(store).getAll();
  await done(tx);
  return req.result as T[];
}

export async function put<T>(store: StoreName, value: T): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(store, 'readwrite');
  tx.objectStore(store).put(value);
  await done(tx);
}

export async function getSettings(): Promise<Settings> {
  const rows = await getAll<Settings>('settings');
  return { ...DEFAULT_SETTINGS, ...rows[0] };
}

export function formatOrderNumber(prefix: string, n: number): string {
  return prefix + String(n).padStart(5, '0');
}

/**
 * Menyimpan order baru (dipakai mulai Fase 2).
 * Penghitung nomor dan order ditulis dalam SATU transaksi:
 * kalau salah satu gagal, dua-duanya batal, jadi nomor tidak pernah ganda.
 */
export async function createOrder(
  data: Omit<Order, 'number'>,
  prefix = DEFAULT_SETTINGS.orderPrefix,
): Promise<Order> {
  const db = await openDb();
  const tx = db.transaction(['orders', 'counters'], 'readwrite');
  const counters = tx.objectStore('counters');
  let saved!: Order;
  const read = counters.get('order');
  read.onsuccess = () => {
    const next = ((read.result?.value as number | undefined) ?? 0) + 1;
    saved = { ...data, number: formatOrderNumber(prefix, next) };
    counters.put({ id: 'order', value: next });
    tx.objectStore('orders').add(saved);
  };
  await done(tx);
  return saved;
}

export interface Snapshot { orders: Order[]; payments: Payment[]; expenses: Expense[] }

export async function loadSnapshot(): Promise<Snapshot> {
  const [orders, payments, expenses] = await Promise.all([
    getAll<Order>('orders'),
    getAll<Payment>('payments'),
    getAll<Expense>('expenses'),
  ]);
  return { orders, payments, expenses };
}

/** Meminta Android agar tidak menghapus data otomatis saat memori penuh. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  return (await navigator.storage.persisted()) || (await navigator.storage.persist());
}
