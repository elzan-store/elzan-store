import type { Snapshot } from '../db';
import { dashboardStats, rupiah } from '../calc';
import { Card, Header, OrderList, Stat } from '../components';
import { Icon } from '../icons';

export default function Dashboard({ data, businessName, onAdd }: {
  data: Snapshot; businessName: string; onAdd: () => void;
}) {
  const now = Date.now();
  const s = dashboardStats(data, now);
  const latest = [...data.orders].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);
  const today = new Date(now).toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  return (
    <>
      <Header title={businessName} subtitle={today} />
      <main className="space-y-3 p-4">
        <Card className="border-l-4 border-emerald-600">
          <p className="text-sm text-gray-500">Keuntungan bersih hari ini</p>
          <p className={`text-4xl font-extrabold tabular-nums ${s.profit < 0 ? 'text-red-600' : 'text-emerald-700'}`}>
            {rupiah(s.profit)}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3 border-t pt-3 text-sm">
            <div>
              <p className="text-gray-500">Pendapatan jasa</p>
              <p className="font-bold tabular-nums">{rupiah(s.revenue)}</p>
            </div>
            <div>
              <p className="text-gray-500">Pengeluaran</p>
              <p className="font-bold tabular-nums">{rupiah(s.expense)}</p>
            </div>
          </div>
        </Card>

        <button onClick={onAdd}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 py-4 text-lg font-bold text-white active:bg-emerald-800">
          <Icon name="plus" /> Tambah Order
        </button>

        <div className="grid grid-cols-2 gap-3">
          <Stat label="Order hari ini" value={String(s.ordersToday)} />
          <Stat label="Sedang diproses" value={String(s.processing)} hint={`${s.waiting} menunggu`} />
          <Stat label="Belum lunas" value={String(s.unpaid)} />
          <Stat label="Uang muka pelanggan" value={rupiah(s.advance)} />
        </div>
        <Stat label="Dana titipan belanja belum dipertanggungjawabkan" value={rupiah(s.heldFunds)}
          hint="Uang milik pelanggan, bukan keuntungan Anda." />

        <h2 className="pt-2 font-bold text-gray-700">Order terbaru</h2>
        <OrderList orders={latest} payments={data.payments} empty="Belum ada order." />
      </main>
    </>
  );
}
