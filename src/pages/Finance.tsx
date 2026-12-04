import type { Snapshot } from '../db';
import { dashboardStats, rupiah } from '../calc';
import { Card, Header, Stat } from '../components';

export default function Finance({ data }: { data: Snapshot }) {
  const s = dashboardStats(data, Date.now());
  return (
    <>
      <Header title="Keuangan" subtitle="Ringkasan hari ini" />
      <main className="space-y-3 p-4">
        <Stat label="Pendapatan jasa" value={rupiah(s.revenue)} />
        <Stat label="Pengeluaran usaha" value={rupiah(s.expense)} />
        <Stat label="Laba bersih" value={rupiah(s.profit)} />
        <Stat label="Saldo dana titipan (semua tanggal)" value={rupiah(s.heldFunds)} />
        <Card className="text-sm text-gray-600">
          Pencatatan pembayaran dan pengeluaran dibuat di Fase 4.
        </Card>
      </main>
    </>
  );
}
