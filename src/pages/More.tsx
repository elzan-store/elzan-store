import { useEffect, useState, type FormEvent } from 'react';
import { put, requestPersistentStorage } from '../db';
import type { Settings } from '../types';
import { Card, Header } from '../components';
import { runSelfTest, type TestResult } from '../selftest';
import { toMoney } from '../order-form';

const FARE_FIELDS = [
  ['baseFare', 'Tarif dasar ongkir (Rp)'],
  ['perKmFare', 'Tarif per kilometer (Rp)'],
  ['defaultServiceFee', 'Biaya jasa default per layanan (Rp)'],
] as const;

export default function More({ settings, onSaved }: { settings: Settings; onSaved: () => Promise<void> }) {
  const [name, setName] = useState(settings.businessName);
  const [message, setMessage] = useState('');
  const [fares, setFares] = useState({
    baseFare: String(settings.baseFare || ''),
    perKmFare: String(settings.perKmFare || ''),
    defaultServiceFee: String(settings.defaultServiceFee || ''),
  });
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [results, setResults] = useState<TestResult[]>([]);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    requestPersistentStorage().then(setPersisted).catch(() => setPersisted(false));
  }, []);

  async function save(e: FormEvent) {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return setMessage('Nama usaha tidak boleh kosong.');
    try {
      await put<Settings>('settings', {
        ...settings,
        businessName: clean,
        baseFare: toMoney(fares.baseFare),
        perKmFare: toMoney(fares.perKmFare),
        defaultServiceFee: toMoney(fares.defaultServiceFee),
      });
      await onSaved();
      setMessage('Tersimpan.');
    } catch {
      setMessage('Gagal menyimpan. Periksa sisa memori HP, lalu coba lagi.');
    }
  }

  async function test() {
    setTesting(true);
    setResults(await runSelfTest());
    setTesting(false);
  }

  return (
    <>
      <Header title="Lainnya" />
      <main className="space-y-3 p-4">
        <div className="grid grid-cols-2 gap-3">
          <a href="#pelanggan" className="rounded-2xl bg-white p-4 text-center font-bold shadow-sm">Pelanggan</a>
          <a href="#outlet" className="rounded-2xl bg-white p-4 text-center font-bold shadow-sm">Outlet</a>
        </div>
        <Card>
          <form onSubmit={save} className="space-y-3">
            <label className="block text-sm font-semibold" htmlFor="nama">Nama usaha</label>
            <input id="nama" value={name} maxLength={40}
              onChange={(e) => { setName(e.target.value); setMessage(''); }}
              className="w-full rounded-xl border border-gray-300 px-3 py-3" />
            {FARE_FIELDS.map(([key, label]) => (
              <label key={key} className="block text-sm font-semibold">
                {label}
                <input inputMode="numeric" placeholder="0"
                  value={fares[key] ? toMoney(fares[key]).toLocaleString('id-ID') : ''}
                  onChange={(e) => {
                    setFares({ ...fares, [key]: e.target.value.replace(/\D/g, '').slice(0, 9) });
                    setMessage('');
                  }}
                  className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-3 text-base font-normal" />
              </label>
            ))}
            <button className="w-full rounded-xl bg-emerald-700 py-3 font-bold text-white">Simpan</button>
            {message && <p role="status" className="text-sm text-gray-700">{message}</p>}
          </form>
        </Card>

        <Card className="space-y-3">
          <p className="font-semibold">Pemeriksaan aplikasi</p>
          <p className="text-sm text-gray-600">
            Menguji database dan rumus memakai database sementara. Data asli Anda tidak disentuh.
          </p>
          <button onClick={test} disabled={testing}
            className="w-full rounded-xl bg-gray-800 py-3 font-bold text-white disabled:opacity-50">
            {testing ? 'Memeriksa...' : 'Jalankan pemeriksaan'}
          </button>
          <ul className="space-y-1 text-sm">
            {results.map((r) => (
              <li key={r.name} className={r.ok ? 'text-emerald-700' : 'text-red-600'}>
                {r.ok ? '✔' : '✘'} {r.name}{r.detail ? ` (${r.detail})` : ''}
              </li>
            ))}
          </ul>
        </Card>

        <Card className="text-sm text-gray-600">
          Perlindungan data dari penghapusan otomatis:{' '}
          <b>{persisted === null ? 'memeriksa...' : persisted ? 'aktif' : 'belum aktif'}</b>.
          Backup dan pengaturan lain menyusul di fase berikutnya.
        </Card>
      </main>
    </>
  );
}
