import { useState, type ReactNode } from 'react';
import type { Order, OrderStatus, Payment } from './types';
import { orderTotal, remaining, rupiah } from './calc';

export const INPUT = 'w-full min-w-0 rounded-xl border border-gray-300 bg-white px-3 py-3 text-base';
export const PRIMARY = 'w-full rounded-2xl bg-emerald-700 py-4 font-bold text-white disabled:opacity-50';
export const SECONDARY = 'w-full rounded-xl border-2 border-emerald-600 py-3 font-semibold text-emerald-700';

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-gray-700">{label}</span>
      {children}
    </label>
  );
}

export function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${strong ? 'text-lg font-bold' : 'text-sm'}`}>
      <span>{label}</span><span className="tabular-nums">{value}</span>
    </div>
  );
}

/** Daftar layar penuh dengan pencarian. */
export function Picker({ title, options, empty, onPick, onClose }: {
  title: string; empty: string;
  options: { id: string; label: string; hint?: string }[];
  onPick: (id: string) => void; onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const found = options.filter((o) => `${o.label} ${o.hint ?? ''}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <div role="dialog" aria-label={title} className="fixed inset-0 z-20 flex flex-col bg-gray-100">
      <div className="mx-auto flex w-full max-w-md items-center justify-between bg-emerald-700 p-4 text-white">
        <h2 className="text-lg font-bold">{title}</h2>
        <button type="button" onClick={onClose} className="rounded-lg px-3 py-2 font-semibold">Tutup</button>
      </div>
      <div className="mx-auto w-full max-w-md p-4 pb-2">
        <input className={INPUT} placeholder="Cari..." aria-label="Cari" value={query}
          onChange={(e) => setQuery(e.target.value)} />
      </div>
      <ul className="mx-auto w-full max-w-md flex-1 space-y-2 overflow-y-auto px-4 pb-6">
        {found.map((o) => (
          <li key={o.id}>
            <button type="button" onClick={() => onPick(o.id)}
              className="w-full rounded-xl bg-white p-4 text-left shadow-sm">
              <span className="block font-semibold">{o.label}</span>
              {o.hint && <span className="block text-sm text-gray-500">{o.hint}</span>}
            </button>
          </li>
        ))}
        {found.length === 0 && <li className="p-4 text-center text-sm text-gray-500">{empty}</li>}
      </ul>
    </div>
  );
}

export function Header({ title, subtitle, back }: { title: string; subtitle?: string; back?: string }) {
  return (
    <header className="bg-emerald-700 px-4 pb-4 pt-5 text-white">
      {back && <a href={back} className="mb-2 inline-block py-1 text-sm font-semibold">&larr; Kembali</a>}
      <h1 className="text-xl font-bold">{title}</h1>
      {subtitle && <p className="text-sm text-emerald-100">{subtitle}</p>}
    </header>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl bg-white p-4 shadow-sm ${className}`}>{children}</section>;
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card>
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className="mt-1 text-xl font-bold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </Card>
  );
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  menunggu: 'Menunggu',
  diproses: 'Diproses',
  siap_diantar: 'Siap Diantar',
  diantar: 'Dalam Pengantaran',
  selesai: 'Selesai',
  dibatalkan: 'Dibatalkan',
};

export function OrderList({ orders, payments, empty }: {
  orders: Order[]; payments: Payment[]; empty: string;
}) {
  if (orders.length === 0) {
    return <Card className="text-center text-sm text-gray-500">{empty}</Card>;
  }
  return (
    <ul className="space-y-2">
      {orders.map((o) => {
        const due = remaining(o, payments);
        return (
          <li key={o.id}>
            <a href={`#order/${o.id}`} className="block">
            <Card>
              <div className="flex justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{o.customerName}</p>
                  <p className="text-xs text-gray-500">{o.number} · {STATUS_LABEL[o.status]}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold tabular-nums">{rupiah(orderTotal(o))}</p>
                  {o.status !== 'dibatalkan' && (
                    <p className={`text-xs ${due > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                      {due > 0 ? `Sisa ${rupiah(due)}` : 'Lunas'}
                    </p>
                  )}
                </div>
              </div>
            </Card>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
