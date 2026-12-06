import { useState, type FormEvent } from 'react';
import { put, remove, type Snapshot } from '../db';
import { customerSummary, rupiah } from '../calc';
import { Card, Field, Header, INPUT, OrderList, PRIMARY, Row, SECONDARY } from '../components';
import { normalizePhone } from '../contacts';
import { newId } from '../order-form';
import type { Customer } from '../types';

export default function Customers({ id, data, onChanged }: {
  id?: string; data: Snapshot; onChanged: () => Promise<void>;
}) {
  const current = data.customers.find((c) => c.id === id);
  const [query, setQuery] = useState('');
  const [form, setForm] = useState({
    name: current?.name ?? '', whatsapp: current?.whatsapp ?? '',
    address: current?.address ?? '', notes: current?.notes ?? '',
  });
  const [message, setMessage] = useState('');

  if (!id) {
    const list = data.customers
      .filter((c) => `${c.name} ${c.whatsapp}`.toLowerCase().includes(query.toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name));
    return (
      <>
        <Header title="Pelanggan" back="#lainnya" />
        <main className="space-y-3 p-4">
          <a href="#pelanggan/baru" className={`block text-center ${PRIMARY}`}>+ Tambah pelanggan</a>
          <input className={INPUT} aria-label="Cari pelanggan" placeholder="Cari nama atau nomor"
            value={query} onChange={(e) => setQuery(e.target.value)} />
          {list.map((c) => {
            const s = customerSummary(c, data.orders, data.payments);
            return (
              <a key={c.id} href={`#pelanggan/${c.id}`} className="block">
                <Card>
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-sm text-gray-500">
                    {s.count} order{s.debt > 0 && ` · piutang ${rupiah(s.debt)}`}
                  </p>
                </Card>
              </a>
            );
          })}
          {list.length === 0 && <Card className="text-center text-sm text-gray-500">Belum ada pelanggan.</Card>}
        </main>
      </>
    );
  }

  if (id !== 'baru' && !current) return <Header title="Pelanggan tidak ditemukan" back="#pelanggan" />;

  const summary = current && customerSummary(current, data.orders, data.payments);

  async function save(e: FormEvent) {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) return setMessage('Nama wajib diisi.');
    const phone = normalizePhone(form.whatsapp);
    if (form.whatsapp.trim() && (phone.length < 10 || phone.length > 15)) {
      return setMessage('Nomor WhatsApp tidak valid.');
    }
    const twin = data.customers.find((c) => phone && c.id !== current?.id && normalizePhone(c.whatsapp) === phone);
    if (twin) return setMessage(`Nomor ini sudah dipakai ${twin.name}.`);
    try {
      await put<Customer>('customers', {
        id: current?.id ?? newId(),
        createdAt: current?.createdAt ?? Date.now(),
        name,
        whatsapp: form.whatsapp.trim(),
        address: form.address.trim(),
        notes: form.notes.trim(),
      });
      await onChanged();
      if (current) setMessage('Tersimpan.');
      else location.hash = 'pelanggan';
    } catch {
      setMessage('Gagal menyimpan. Coba lagi.');
    }
  }

  async function erase() {
    if (!window.confirm(`Hapus pelanggan ${current!.name}? Riwayat order tetap disimpan.`)) return;
    try {
      await remove('customers', current!.id);
      await onChanged();
      location.hash = 'pelanggan';
    } catch {
      setMessage('Gagal menghapus. Coba lagi.');
    }
  }

  const bind = (key: keyof typeof form) => ({
    className: INPUT,
    value: form[key],
    onChange: (e: { target: { value: string } }) => { setForm({ ...form, [key]: e.target.value }); setMessage(''); },
  });

  return (
    <>
      <Header title={current ? current.name : 'Pelanggan baru'} back="#pelanggan" />
      <main className="space-y-3 p-4">
        {summary && (
          <Card className="space-y-1">
            <Row label="Jumlah order" value={String(summary.count)} />
            <Row label="Total transaksi" value={rupiah(summary.total)} />
            <Row label="Total piutang" value={rupiah(summary.debt)} />
          </Card>
        )}
        <Card>
          <form onSubmit={save} className="space-y-3">
            <Field label="Nama"><input {...bind('name')} /></Field>
            <Field label="Nomor WhatsApp"><input type="tel" {...bind('whatsapp')} /></Field>
            <Field label="Alamat"><textarea rows={2} {...bind('address')} /></Field>
            <Field label="Catatan"><textarea rows={2} {...bind('notes')} /></Field>
            <button className={PRIMARY}>Simpan pelanggan</button>
            {message && <p role="status" className="text-sm">{message}</p>}
          </form>
        </Card>
        {current && (
          <>
            <h2 className="font-bold text-gray-700">Riwayat pesanan</h2>
            <OrderList orders={summary!.orders} payments={data.payments} empty="Belum ada pesanan." />
            <button onClick={erase} className={`${SECONDARY} !border-red-600 !text-red-600`}>Hapus pelanggan</button>
          </>
        )}
      </main>
    </>
  );
}
