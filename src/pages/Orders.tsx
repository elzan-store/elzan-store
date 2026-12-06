import { useState } from 'react';
import type { Snapshot } from '../db';
import type { Order } from '../types';
import { Header, INPUT, OrderList } from '../components';

const FILTERS: { key: string; label: string; match: (o: Order) => boolean }[] = [
  { key: 'aktif', label: 'Belum selesai', match: (o) => o.status !== 'selesai' && o.status !== 'dibatalkan' },
  { key: 'selesai', label: 'Selesai', match: (o) => o.status === 'selesai' },
  { key: 'batal', label: 'Dibatalkan', match: (o) => o.status === 'dibatalkan' },
  { key: 'semua', label: 'Semua', match: () => true },
];

export default function Orders({ data }: { data: Snapshot }) {
  const [active, setActive] = useState('aktif');
  const [query, setQuery] = useState('');
  const filter = FILTERS.find((f) => f.key === active)!;
  const q = query.trim().toLowerCase();
  // saat mencari, semua order ikut diperiksa
  const list = data.orders
    .filter(q ? (o) => `${o.number} ${o.customerName} ${o.whatsapp}`.toLowerCase().includes(q) : filter.match)
    .sort((a, b) => b.createdAt - a.createdAt);

  return (
    <>
      <Header title="Pesanan" />
      <main className="space-y-3 p-4">
        <input className={INPUT} aria-label="Cari order" placeholder="Cari nama, nomor order, atau WhatsApp"
          value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="grid grid-cols-2 gap-2">
          {FILTERS.map((f) => (
            <button key={f.key} onClick={() => { setActive(f.key); setQuery(''); }}
              className={`rounded-xl py-3 text-sm font-semibold ${
                active === f.key ? 'bg-gray-800 text-white' : 'bg-white text-gray-700'}`}>
              {f.label} ({data.orders.filter(f.match).length})
            </button>
          ))}
        </div>
        <OrderList orders={list} payments={data.payments} empty="Tidak ada order di daftar ini." />
      </main>
    </>
  );
}
