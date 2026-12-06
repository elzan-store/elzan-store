import { useState, type FormEvent } from 'react';
import { put, remove, type Snapshot } from '../db';
import { rupiah } from '../calc';
import { Card, Field, Header, INPUT, PRIMARY, SECONDARY } from '../components';
import { parseMenu } from '../contacts';
import { newId } from '../order-form';
import type { Outlet } from '../types';

const CATEGORIES = ['Makanan', 'Minuman', 'Jajanan', 'Sembako', 'Minimarket', 'Lainnya'];

export default function Outlets({ id, data, onChanged }: {
  id?: string; data: Snapshot; onChanged: () => Promise<void>;
}) {
  const current = data.outlets.find((o) => o.id === id);
  const [query, setQuery] = useState('');
  const [form, setForm] = useState({
    name: current?.name ?? '', category: current?.category ?? CATEGORIES[0],
    address: current?.address ?? '', phone: current?.phone ?? '', notes: current?.notes ?? '',
    menu: current?.menu.map((i) => `${i.name} = ${i.price}`).join('\n') ?? '',
  });
  const [message, setMessage] = useState('');

  if (!id) {
    const list = data.outlets
      .filter((o) => `${o.name} ${o.category}`.toLowerCase().includes(query.toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name));
    return (
      <>
        <Header title="Outlet" back="#lainnya" />
        <main className="space-y-3 p-4">
          <a href="#outlet/baru" className={`block text-center ${PRIMARY}`}>+ Tambah outlet</a>
          <input className={INPUT} aria-label="Cari outlet" placeholder="Cari nama atau kategori"
            value={query} onChange={(e) => setQuery(e.target.value)} />
          {list.map((o) => (
            <a key={o.id} href={`#outlet/${o.id}`} className="block">
              <Card>
                <p className="font-semibold">{o.name}</p>
                <p className="text-sm text-gray-500">
                  {o.category} · {o.menu.length} menu
                  {o.menu.length > 0 && ` mulai ${rupiah(Math.min(...o.menu.map((i) => i.price)))}`}
                </p>
              </Card>
            </a>
          ))}
          {list.length === 0 && <Card className="text-center text-sm text-gray-500">Belum ada outlet.</Card>}
        </main>
      </>
    );
  }

  if (id !== 'baru' && !current) return <Header title="Outlet tidak ditemukan" back="#outlet" />;

  async function save(e: FormEvent) {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) return setMessage('Nama outlet wajib diisi.');
    if (data.outlets.some((o) => o.id !== current?.id && o.name.toLowerCase() === name.toLowerCase())) {
      return setMessage('Nama outlet itu sudah ada.');
    }
    const menu = parseMenu(form.menu);
    if (menu.bad.length) return setMessage(`Baris menu belum benar: "${menu.bad[0]}". Contoh: Seblak = 12000`);
    try {
      await put<Outlet>('outlets', {
        id: current?.id ?? newId(),
        name,
        category: form.category,
        address: form.address.trim(),
        phone: form.phone.trim(),
        notes: form.notes.trim(),
        menu: menu.items,
      });
      await onChanged();
      if (current) setMessage('Tersimpan.');
      else location.hash = 'outlet';
    } catch {
      setMessage('Gagal menyimpan. Coba lagi.');
    }
  }

  async function erase() {
    if (!window.confirm(`Hapus outlet ${current!.name}? Order lama tidak berubah.`)) return;
    try {
      await remove('outlets', current!.id);
      await onChanged();
      location.hash = 'outlet';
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
      <Header title={current ? current.name : 'Outlet baru'} back="#outlet" />
      <main className="space-y-3 p-4">
        <Card>
          <form onSubmit={save} className="space-y-3">
            <Field label="Nama outlet"><input {...bind('name')} /></Field>
            <Field label="Kategori">
              <select {...bind('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
            </Field>
            <Field label="Alamat"><textarea rows={2} {...bind('address')} /></Field>
            <Field label="Nomor telepon"><input type="tel" {...bind('phone')} /></Field>
            <Field label="Catatan"><input {...bind('notes')} /></Field>
            <Field label="Menu dan harga (opsional, satu per baris)">
              <textarea rows={6} placeholder={'Seblak = 12000\nEs teh = 3000'} {...bind('menu')} />
            </Field>
            <button className={PRIMARY}>Simpan outlet</button>
            {message && <p role="status" className="text-sm">{message}</p>}
          </form>
        </Card>
        {current && (
          <button onClick={erase} className={`${SECONDARY} !border-red-600 !text-red-600`}>Hapus outlet</button>
        )}
      </main>
    </>
  );
}
