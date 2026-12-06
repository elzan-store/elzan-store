import { useState } from 'react';
import { setOrderStatus, type Snapshot } from '../db';
import { goodsTotal, netPaid, orderTotal, remaining, rupiah } from '../calc';
import { Card, Header, PRIMARY, Row, SECONDARY, STATUS_LABEL } from '../components';
import type { OrderStatus } from '../types';

const STEPS: OrderStatus[] = ['menunggu', 'diproses', 'siap_diantar', 'diantar', 'selesai'];

const when = (at: number) =>
  new Date(at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

export default function OrderDetail({ id, data, onChanged }: {
  id: string; data: Snapshot; onChanged: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const order = data.orders.find((o) => o.id === id);

  if (!order) {
    return (
      <>
        <Header title="Order tidak ditemukan" back="#pesanan" />
      </>
    );
  }

  async function change(status: OrderStatus, question?: string) {
    if (question && !window.confirm(question)) return;
    setBusy(true);
    setError('');
    try {
      await setOrderStatus(id, status);
      await onChanged();
    } catch {
      setError('Status gagal disimpan. Coba lagi.');
    } finally {
      setBusy(false);
    }
  }

  const closed = order.status === 'selesai' || order.status === 'dibatalkan';

  return (
    <>
      <Header title={order.number} subtitle={`${STATUS_LABEL[order.status]} · ${when(order.createdAt)}`} back="#pesanan" />
      <main className="space-y-3 p-4">
        <Card className="space-y-1">
          <p className="font-bold">{order.customerName}</p>
          {order.whatsapp && <p className="text-sm">{order.whatsapp}</p>}
          {order.address && <p className="text-sm text-gray-600">{order.address}</p>}
          {order.notes && <p className="text-sm text-gray-600">Catatan: {order.notes}</p>}
        </Card>

        <Card className="space-y-3">
          <h2 className="font-bold">Status</h2>
          {!closed && (
            <>
              <div className="grid grid-cols-2 gap-2">
                {STEPS.slice(0, 4).map((s) => (
                  <button key={s} disabled={busy} aria-pressed={order.status === s} onClick={() => change(s)}
                    className={`rounded-xl py-3 text-sm font-semibold ${
                      order.status === s ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-700'}`}>
                    {STATUS_LABEL[s]}
                  </button>
                ))}
              </div>
              <button disabled={busy} className={PRIMARY}
                onClick={() => change('selesai', 'Tandai order ini Selesai?')}>
                Selesai
              </button>
              <button disabled={busy} className="w-full py-3 text-sm font-semibold text-red-600"
                onClick={() => change('dibatalkan', `Batalkan order ${order.number}? Order tetap tercatat di riwayat.`)}>
                Batalkan order
              </button>
            </>
          )}
          {closed && (
            <button disabled={busy} className={SECONDARY}
              onClick={() => change('diproses', 'Buka kembali order ini menjadi Diproses?')}>
              Buka kembali order
            </button>
          )}
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <ul className="space-y-1 border-t pt-2 text-sm text-gray-600">
            {order.statusHistory.map((h, n) => (
              <li key={n} className="flex justify-between gap-3">
                <span>{STATUS_LABEL[h.status]}</span><span>{when(h.at)}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="space-y-2">
          {order.services.map((s) => (
            <div key={s.id} className="space-y-1">
              <p className="font-semibold">{s.name}{s.outlet && ` (${s.outlet})`}</p>
              {s.items.map((i) => (
                <Row key={i.id} label={`${i.qty} x ${i.name}`} value={rupiah(i.qty * i.price)} />
              ))}
              {s.serviceFee > 0 && <Row label="Biaya jasa" value={rupiah(s.serviceFee)} />}
              {s.notes && <p className="text-sm text-gray-600">Catatan: {s.notes}</p>}
            </div>
          ))}
          <hr />
          {goodsTotal(order) > 0 && <Row label="Belanja" value={rupiah(goodsTotal(order))} />}
          {order.deliveryFee > 0 && <Row label="Ongkir" value={rupiah(order.deliveryFee)} />}
          {order.extraFees.map((f) => <Row key={f.id} label={f.label} value={rupiah(f.amount)} />)}
          {order.discount > 0 && <Row label="Diskon" value={rupiah(-order.discount)} />}
          <Row strong label="Total" value={rupiah(orderTotal(order))} />
          <Row label="Sudah dibayar" value={rupiah(netPaid(order.id, data.payments))} />
          <Row label="Sisa tagihan" value={rupiah(remaining(order, data.payments))} />
        </Card>
      </main>
    </>
  );
}
