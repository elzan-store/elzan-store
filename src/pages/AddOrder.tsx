import { useEffect, useState } from 'react';
import { createOrder } from '../db';
import { goodsTotal, orderTotal, rupiah, serviceRevenue } from '../calc';
import { Card, Field, Header, INPUT, Picker, Row, SECONDARY } from '../components';
import { canPickContact, pickContact } from '../contacts';
import type { Customer, DeliveryMode, Order, Outlet, ServiceType, Settings } from '../types';
import {
  autoFee, buildOrder, deliveryFee, emptyDraft, FEE_LABELS, loadDraft, newId, newItem,
  newService, SERVICE_LABEL, storeDraft, toMoney, validate,
  type Draft, type DraftItem, type DraftService,
} from '../order-form';

const ADD = 'w-full rounded-xl border-2 border-dashed border-emerald-600 py-3 font-semibold text-emerald-700';
const REMOVE = 'rounded-lg px-3 py-2 text-sm font-semibold text-red-600';

function Money({ label, value, onChange, readOnly = false }: {
  label: string; value: string; onChange?: (v: string) => void; readOnly?: boolean;
}) {
  return (
    <Field label={label}>
      <input inputMode="numeric" readOnly={readOnly} placeholder="0"
        value={value ? toMoney(value).toLocaleString('id-ID') : ''}
        onChange={(e) => onChange?.(e.target.value.replace(/\D/g, '').slice(0, 10))}
        className={`${INPUT} tabular-nums ${readOnly ? 'bg-gray-100' : ''}`} />
    </Field>
  );
}

function ServiceCard({ service, index, outlets, onChange, onRemove }: {
  service: DraftService; index: number; outlets: Outlet[];
  onChange: (s: DraftService) => void; onRemove: () => void;
}) {
  const set = (patch: Partial<DraftService>) => onChange({ ...service, ...patch });
  const setItem = (id: string, patch: Partial<DraftItem>) =>
    set({ items: service.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });
  const [picking, setPicking] = useState<'outlet' | 'menu' | null>(null);
  const outlet = outlets.find((o) => o.name === service.outlet);
  const subtotal = service.items.reduce((t, i) => t + toMoney(i.qty) * toMoney(i.price), 0);

  return (
    <Card className="space-y-3 border-l-4 border-emerald-600">
      <div className="flex items-center justify-between">
        <h3 className="font-bold">Layanan {index + 1}</h3>
        <button type="button" onClick={onRemove} className={REMOVE}>Hapus layanan</button>
      </div>
      <Field label="Jenis layanan">
        <select className={INPUT} value={service.type}
          onChange={(e) => {
            const type = e.target.value as ServiceType;
            // nama ikut berganti kalau belum Anda ubah sendiri
            const auto = service.name === SERVICE_LABEL[service.type];
            set({ type, name: auto ? SERVICE_LABEL[type] : service.name });
          }}>
          {Object.entries(SERVICE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </Field>
      <Field label="Nama layanan">
        <input className={INPUT} value={service.name} onChange={(e) => set({ name: e.target.value })} />
      </Field>
      <Field label="Outlet / tempat beli">
        <input className={INPUT} value={service.outlet} onChange={(e) => set({ outlet: e.target.value })} />
      </Field>
      {outlets.length > 0 && (
        <button type="button" className={SECONDARY} onClick={() => setPicking('outlet')}>
          Pilih dari daftar outlet
        </button>
      )}
      {outlet && outlet.menu.length > 0 && (
        <button type="button" className={SECONDARY} onClick={() => setPicking('menu')}>
          Pilih barang dari menu {outlet.name}
        </button>
      )}
      {picking === 'outlet' && (
        <Picker title="Pilih outlet" empty="Outlet tidak ditemukan." onClose={() => setPicking(null)}
          options={outlets.map((o) => ({ id: o.id, label: o.name, hint: `${o.category} ${o.address}` }))}
          onPick={(id) => {
            set({ outlet: outlets.find((o) => o.id === id)!.name });
            setPicking(null);
          }} />
      )}
      {picking === 'menu' && outlet && (
        <Picker title={`Menu ${outlet.name}`} empty="Menu tidak ditemukan." onClose={() => setPicking(null)}
          options={outlet.menu.map((i, n) => ({ id: String(n), label: i.name, hint: rupiah(i.price) }))}
          onPick={(id) => {
            const chosen = outlet.menu[Number(id)];
            set({ items: [...service.items, { ...newItem(), name: chosen.name, price: String(chosen.price) }] });
            setPicking(null);
          }} />
      )}

      {service.items.map((item, n) => (
        <div key={item.id} className="space-y-2 rounded-xl bg-gray-50 p-3">
          <Field label={`Barang ${n + 1}`}>
            <input className={INPUT} value={item.name}
              onChange={(e) => setItem(item.id, { name: e.target.value })} />
          </Field>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Jumlah">
              <input className={INPUT} inputMode="numeric" value={item.qty}
                onChange={(e) => setItem(item.id, { qty: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
            </Field>
            <div className="col-span-2">
              <Money label="Harga satuan" value={item.price} onChange={(v) => setItem(item.id, { price: v })} />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm tabular-nums">
              Subtotal <b>{rupiah(toMoney(item.qty) * toMoney(item.price))}</b>
            </span>
            <button type="button" className={REMOVE}
              onClick={() => window.confirm('Hapus barang ini?') &&
                set({ items: service.items.filter((i) => i.id !== item.id) })}>
              Hapus
            </button>
          </div>
        </div>
      ))}
      <button type="button" className={ADD} onClick={() => set({ items: [...service.items, newItem()] })}>
        + Tambah barang
      </button>
      {service.items.length > 0 && <Row label="Subtotal belanja layanan ini" value={rupiah(subtotal)} />}

      <Money label="Biaya jasa" value={service.serviceFee} onChange={(v) => set({ serviceFee: v })} />
      <Field label="Catatan layanan">
        <input className={INPUT} value={service.notes} onChange={(e) => set({ notes: e.target.value })} />
      </Field>
    </Card>
  );
}

const MODES: { key: DeliveryMode; label: string }[] = [
  { key: 'otomatis', label: 'Otomatis' },
  { key: 'manual', label: 'Manual' },
  { key: 'otomatis_edit', label: 'Otomatis, bisa diedit' },
];

export default function AddOrder({ settings, customers, outlets, onSaved, onHome, onSettings }: {
  settings: Settings; customers: Customer[]; outlets: Outlet[]; onSaved: () => Promise<void>; onHome: () => void; onSettings: () => void;
}) {
  const [draft, setDraft] = useState<Draft>(loadDraft);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<Order | null>(null);
  const [choosing, setChoosing] = useState(false);

  useEffect(() => { if (!saved) storeDraft(draft); }, [draft, saved]);

  const set = (patch: Partial<Draft>) => { setDraft((d) => ({ ...d, ...patch })); setErrors([]); };

  const preview: Order = { ...buildOrder(draft, settings, 0), number: '' };
  const fee = deliveryFee(draft, settings);
  const auto = autoFee(draft.distance, settings);
  const noTariff = !settings.baseFare && !settings.perKmFare;

  async function fromContacts() {
    try {
      const contact = await pickContact();
      if (contact) set({ ...contact, customerId: undefined, address: '' });
    } catch {
      setErrors(['Kontak tidak bisa dibuka. Isi nama dan nomor secara manual.']);
    }
  }

  async function save() {
    const found = validate(draft, settings);
    if (found.length) return setErrors(found);
    setSaving(true);
    try {
      const data = buildOrder(draft, settings, Date.now());
      // pelanggan lama yang sudah dihapus tidak ditautkan lagi
      if (!customers.some((c) => c.id === data.customerId)) data.customerId = undefined;
      const customer: Customer | undefined = draft.saveCustomer && !data.customerId
        ? { id: newId(), name: data.customerName, whatsapp: data.whatsapp,
            address: data.address, notes: '', createdAt: data.createdAt }
        : undefined;
      const order = await createOrder(data, settings.orderPrefix, customer);
      storeDraft(null);
      setSaved(order);
      window.scrollTo(0, 0);
      onSaved().catch(() => {});
    } catch {
      setErrors(['Order gagal disimpan. Isian Anda masih ada. Periksa memori HP, lalu coba lagi.']);
    } finally {
      setSaving(false);
    }
  }

  function startNew() {
    setDraft(emptyDraft());
    setErrors([]);
    setSaved(null);
    window.scrollTo(0, 0);
  }

  if (saved) {
    return (
      <>
        <Header title="Order tersimpan" subtitle={saved.number} />
        <main className="space-y-3 p-4">
          <Card className="space-y-2">
            <p className="font-bold">{saved.customerName}</p>
            {saved.services.map((s) => (
              <div key={s.id} className="text-sm">
                <p className="font-semibold">{s.name}{s.outlet && ` (${s.outlet})`}</p>
                {s.items.map((i) => (
                  <Row key={i.id} label={`${i.qty} x ${i.name}`} value={rupiah(i.qty * i.price)} />
                ))}
                <Row label="Biaya jasa" value={rupiah(s.serviceFee)} />
              </div>
            ))}
            <hr />
            <Row label="Belanja" value={rupiah(goodsTotal(saved))} />
            <Row label="Ongkir" value={rupiah(saved.deliveryFee)} />
            {saved.extraFees.map((f) => <Row key={f.id} label={f.label} value={rupiah(f.amount)} />)}
            {saved.discount > 0 && <Row label="Diskon" value={rupiah(-saved.discount)} />}
            <Row strong label="Total" value={rupiah(orderTotal(saved))} />
          </Card>
          <button onClick={startNew} className="w-full rounded-2xl bg-emerald-700 py-4 font-bold text-white">
            Buat order lagi
          </button>
          <button onClick={() => { startNew(); onHome(); }}
            className="w-full rounded-2xl bg-gray-800 py-4 font-bold text-white">
            Ke Beranda
          </button>
        </main>
      </>
    );
  }

  return (
    <>
      <Header title="Tambah Order" subtitle="Nomor order dibuat otomatis saat disimpan" />
      <main className="space-y-3 p-4">
        <Card className="space-y-3">
          <h2 className="font-bold">Pelanggan</h2>
          {customers.length > 0 && (
            <button type="button" className={SECONDARY} onClick={() => setChoosing(true)}>
              Pilih pelanggan lama
            </button>
          )}
          {canPickContact() && (
            <button type="button" className={SECONDARY} onClick={fromContacts}>
              Ambil dari kontak HP
            </button>
          )}
          {choosing && (
            <Picker title="Pilih pelanggan" empty="Pelanggan tidak ditemukan." onClose={() => setChoosing(false)}
              options={customers.map((c) => ({ id: c.id, label: c.name, hint: `${c.whatsapp} ${c.address}` }))}
              onPick={(id) => {
                const c = customers.find((x) => x.id === id)!;
                set({ customerId: c.id, customerName: c.name, whatsapp: c.whatsapp, address: c.address });
                setChoosing(false);
              }} />
          )}
          <Field label="Nama pelanggan *">
            <input className={INPUT} value={draft.customerName}
              onChange={(e) => set({ customerName: e.target.value, customerId: undefined })} />
          </Field>
          <Field label="Nomor WhatsApp">
            <input className={INPUT} type="tel" inputMode="tel" value={draft.whatsapp}
              onChange={(e) => set({ whatsapp: e.target.value })} />
          </Field>
          <Field label="Alamat pengiriman">
            <textarea className={INPUT} rows={2} value={draft.address}
              onChange={(e) => set({ address: e.target.value })} />
          </Field>
          <Field label="Catatan pesanan">
            <textarea className={INPUT} rows={2} value={draft.notes}
              onChange={(e) => set({ notes: e.target.value })} />
          </Field>
          {draft.customerId && customers.some((c) => c.id === draft.customerId) ? (
            <p className="text-sm text-emerald-700">Pelanggan lama terpilih.</p>
          ) : (
            <label className="flex items-center gap-3 py-2 text-sm">
              <input type="checkbox" className="h-5 w-5" checked={draft.saveCustomer}
                onChange={(e) => set({ saveCustomer: e.target.checked })} />
              Simpan ke daftar pelanggan
            </label>
          )}
        </Card>

        {draft.services.map((s, n) => (
          <ServiceCard key={s.id} service={s} index={n} outlets={outlets}
            onChange={(next) => set({ services: draft.services.map((x) => (x.id === next.id ? next : x)) })}
            onRemove={() => window.confirm(`Hapus layanan ${n + 1}?`) &&
              set({ services: draft.services.filter((x) => x.id !== s.id) })} />
        ))}
        <button type="button" className={ADD}
          onClick={() => set({ services: [...draft.services, newService('beli_makanan', settings.defaultServiceFee)] })}>
          + Tambah layanan
        </button>

        <Card className="space-y-3">
          <h2 className="font-bold">Ongkir</h2>
          <div className="grid grid-cols-3 gap-2">
            {MODES.map((m) => (
              <button type="button" key={m.key} aria-pressed={draft.deliveryMode === m.key}
                onClick={() => set({ deliveryMode: m.key, editedFee: null })}
                className={`rounded-xl px-1 py-3 text-xs font-semibold ${
                  draft.deliveryMode === m.key ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-700'}`}>
                {m.label}
              </button>
            ))}
          </div>
          <Field label="Jarak (km)">
            <input className={INPUT} inputMode="decimal" placeholder="contoh 2,5" value={draft.distance}
              onChange={(e) => set({ distance: e.target.value })} />
          </Field>
          {draft.deliveryMode !== 'manual' && (
            noTariff ? (
              <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                Tarif ongkir belum diatur.
                <button type="button" onClick={onSettings} className="mt-1 block font-bold underline">
                  Atur tarif di menu Lainnya
                </button>
              </div>
            ) : (
              <p className="text-sm text-gray-600">
                Rumus: {rupiah(settings.baseFare)} + (jarak x {rupiah(settings.perKmFare)}) = <b>{rupiah(auto)}</b>
              </p>
            )
          )}
          {draft.deliveryMode === 'otomatis' && <Money label="Ongkir" readOnly value={String(fee)} />}
          {draft.deliveryMode === 'manual' && (
            <Money label="Ongkir" value={draft.manualFee} onChange={(v) => set({ manualFee: v })} />
          )}
          {draft.deliveryMode === 'otomatis_edit' && (
            <>
              <Money label={draft.editedFee === null ? 'Ongkir (otomatis, bisa diketik ulang)' : 'Ongkir (diubah manual)'}
                value={draft.editedFee ?? String(auto)} onChange={(v) => set({ editedFee: v })} />
              {draft.editedFee !== null && (
                <button type="button" className="text-sm font-semibold text-emerald-700 underline"
                  onClick={() => set({ editedFee: null })}>
                  Kembalikan ke hitungan otomatis
                </button>
              )}
            </>
          )}
        </Card>

        <Card className="space-y-3">
          <h2 className="font-bold">Biaya tambahan dan diskon</h2>
          {draft.extraFees.map((f) => (
            <div key={f.id} className="space-y-2 rounded-xl bg-gray-50 p-3">
              <Field label="Jenis biaya">
                <select className={INPUT} value={f.label}
                  onChange={(e) => set({ extraFees: draft.extraFees.map((x) =>
                    x.id === f.id ? { ...x, label: e.target.value } : x) })}>
                  {FEE_LABELS.map((l) => <option key={l}>{l}</option>)}
                </select>
              </Field>
              <Money label="Nominal" value={f.amount}
                onChange={(v) => set({ extraFees: draft.extraFees.map((x) =>
                  x.id === f.id ? { ...x, amount: v } : x) })} />
              <button type="button" className={REMOVE}
                onClick={() => window.confirm('Hapus biaya ini?') &&
                  set({ extraFees: draft.extraFees.filter((x) => x.id !== f.id) })}>
                Hapus biaya
              </button>
            </div>
          ))}
          <button type="button" className={ADD}
            onClick={() => set({ extraFees: [...draft.extraFees, { id: newId(), label: FEE_LABELS[0], amount: '' }] })}>
            + Tambah biaya
          </button>
          <Money label="Diskon" value={draft.discount} onChange={(v) => set({ discount: v })} />
        </Card>

        <Card className="space-y-2 border-2 border-emerald-600">
          <Row label="Subtotal belanja (uang titipan)" value={rupiah(goodsTotal(preview))} />
          <Row label="Ongkir" value={rupiah(preview.deliveryFee)} />
          <Row label="Biaya jasa" value={rupiah(preview.services.reduce((t, s) => t + s.serviceFee, 0))} />
          <Row label="Biaya tambahan" value={rupiah(preview.extraFees.reduce((t, f) => t + f.amount, 0))} />
          <Row label="Diskon" value={rupiah(-preview.discount)} />
          <hr />
          <Row strong label="Total bayar" value={rupiah(orderTotal(preview))} />
          <Row label="Pendapatan jasa Anda" value={rupiah(serviceRevenue(preview))} />
        </Card>

        {errors.length > 0 && (
          <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {errors.map((e) => <p key={e}>{e}</p>)}
          </div>
        )}
        <button type="button" onClick={save} disabled={saving}
          className="w-full rounded-2xl bg-emerald-700 py-4 text-lg font-bold text-white disabled:opacity-50">
          {saving ? 'Menyimpan...' : 'Simpan Order'}
        </button>
        <button type="button" className="w-full py-3 text-sm font-semibold text-red-600"
          onClick={() => window.confirm('Kosongkan semua isian formulir?') && startNew()}>
          Kosongkan formulir
        </button>
      </main>
    </>
  );
}
