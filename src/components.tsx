import type { ReactNode } from 'react';
import type { Order, OrderStatus, Payment } from './types';
import { orderTotal, remaining, rupiah } from './calc';

export function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="bg-emerald-700 px-4 pb-4 pt-5 text-white">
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
          </li>
        );
      })}
    </ul>
  );
}
