import { useCallback, useEffect, useState } from 'react';
import { getSettings, loadSnapshot, requestPersistentStorage, type Snapshot } from './db';
import type { Settings } from './types';
import { Icon, type IconName } from './icons';
import Dashboard from './pages/Dashboard';
import Orders from './pages/Orders';
import AddOrder from './pages/AddOrder';
import Finance from './pages/Finance';
import More from './pages/More';
import OrderDetail from './pages/OrderDetail';
import Customers from './pages/Customers';
import Outlets from './pages/Outlets';

type Page = 'beranda' | 'pesanan' | 'tambah' | 'keuangan' | 'lainnya';

const NAV: { page: Page; label: string; icon: IconName }[] = [
  { page: 'beranda', label: 'Beranda', icon: 'home' },
  { page: 'pesanan', label: 'Pesanan', icon: 'list' },
  { page: 'tambah', label: 'Tambah Order', icon: 'plus' },
  { page: 'keuangan', label: 'Keuangan', icon: 'wallet' },
  { page: 'lainnya', label: 'Lainnya', icon: 'more' },
];

// Halaman disimpan di alamat (#pesanan, #order/abc) supaya tombol Kembali Android berfungsi.
const readRoute = () => location.hash.slice(1);

// halaman turunan menyorot menu induknya
const PARENT: Record<string, Page> = { order: 'pesanan', pelanggan: 'lainnya', outlet: 'lainnya' };

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const [section, id] = route.split('/');
  const page: Page = PARENT[section] ?? NAV.find((n) => n.page === section)?.page ?? 'beranda';
  const [data, setData] = useState<Snapshot | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      const [snapshot, config] = await Promise.all([loadSnapshot(), getSettings()]);
      setData(snapshot);
      setSettings(config);
      setError('');
    } catch {
      setError('Data tidak bisa dibuka. Jangan pakai mode Samaran, pastikan memori HP tidak penuh.');
    }
  }, []);

  useEffect(() => {
    requestPersistentStorage().catch(() => {});
    const onHash = () => { setRoute(readRoute()); window.scrollTo(0, 0); };
    // muat ulang saat aplikasi dibuka lagi, supaya angka "hari ini" ikut tanggal baru
    const onVisible = () => { if (document.visibilityState === 'visible') reload(); };
    window.addEventListener('hashchange', onHash);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('hashchange', onHash);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [reload]);

  useEffect(() => { reload(); }, [route, reload]);

  const go = (target: Page) => { location.hash = target; };

  if (error) {
    return (
      <div className="p-6 text-center">
        <p className="text-red-600">{error}</p>
        <button onClick={reload} className="mt-4 rounded-xl bg-emerald-700 px-6 py-3 font-bold text-white">
          Coba lagi
        </button>
      </div>
    );
  }
  if (!data || !settings) return <p className="p-6 text-center text-gray-500">Memuat data...</p>;

  return (
    <div className="mx-auto min-h-screen max-w-md pb-24">
      {page === 'beranda' && <Dashboard data={data} businessName={settings.businessName} onAdd={() => go('tambah')} />}
      {section === 'pesanan' && <Orders data={data} />}
      {section === 'order' && <OrderDetail key={id} id={id} data={data} onChanged={reload} />}
      {section === 'pelanggan' && <Customers key={id ?? ''} id={id} data={data} onChanged={reload} />}
      {section === 'outlet' && <Outlets key={id ?? ''} id={id} data={data} onChanged={reload} />}
      {page === 'tambah' && (
        <AddOrder settings={settings} customers={data.customers} outlets={data.outlets} onSaved={reload}
          onHome={() => go('beranda')} onSettings={() => go('lainnya')} />
      )}
      {page === 'keuangan' && <Finance data={data} />}
      {section === 'lainnya' && <More settings={settings} onSaved={reload} />}

      <nav className="fixed inset-x-0 bottom-0 mx-auto grid max-w-md grid-cols-5 border-t bg-white pb-[env(safe-area-inset-bottom)]">
        {NAV.map((n) => (
          <button key={n.page} onClick={() => go(n.page)}
            aria-current={page === n.page ? 'page' : undefined}
            className={`flex min-h-[64px] flex-col items-center justify-center gap-1 text-[11px] font-semibold leading-tight ${
              page === n.page ? 'text-emerald-700' : 'text-gray-500'}`}>
            {n.page === 'tambah'
              ? <span className="rounded-full bg-emerald-700 p-2 text-white"><Icon name={n.icon} /></span>
              : <Icon name={n.icon} />}
            {n.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
