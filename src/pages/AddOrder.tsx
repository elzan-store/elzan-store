import { Card, Header } from '../components';

// Formulir order dibangun di Fase 2. Sengaja tidak ada tombol palsu di sini.
export default function AddOrder() {
  return (
    <>
      <Header title="Tambah Order" />
      <main className="p-4">
        <Card className="text-sm text-gray-600">
          <p className="font-bold text-gray-900">Formulir order belum tersedia.</p>
          <p className="mt-2">
            Akan dibuat di Fase 2: data pelanggan, beberapa layanan dalam satu order,
            kalkulator ongkir, dan total pembayaran.
          </p>
        </Card>
      </main>
    </>
  );
}
