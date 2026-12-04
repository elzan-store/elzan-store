import { useState } from 'react';
import type { Snapshot } from '../db';
import type { Order } from '../types';
import { Header, OrderList } from '../components';

const FILTERS: { key: string; label: string; match: (o: Order) => boolean }[] = [
  { key: 'aktif', label: 'Belum selesai', match: (o) => o.status !== 'selesai' && o.status !== 'dibatalkan' },
  { key: 'selesai', label: 'Selesai', match: (o) => o.status === 'selesai' },
  { key: 'batal', label: 'Dibatalkan', match: (o) => o.status === 'dibatalkan' },
  { key: 'semua', label: 'Semua', match: () => true },
];

export default function Orders({ data }: { data: Snapshot }) {
  const [active, setActive] = useState('aktif');
  const filter = FILTERS.find((f) => f.key === active)!;
  const list = data.orders.filter(filter.match).sort((a, b) => b.createdAt - a.createdAt);

  return (
    <>
      <Header title="Pesanan" />
      <main className="space-y-3 p-4">
        <div className="grid grid-cols-2 gap-2">
          {FILTERS.map((f) => (
            <button key={f.key} onClick={() => setActive(f.key)}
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
