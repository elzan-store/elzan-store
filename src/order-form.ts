// Logika formulir order (tanpa tampilan): isian sementara, ongkir, validasi.
import type { DeliveryMode, Order, ServiceType, Settings } from './types';
import { goodsTotal, serviceRevenue } from './calc';

export const SERVICE_LABEL: Record<ServiceType, string> = {
  beli_makanan: 'Jasa beli makanan',
  beli_minuman: 'Jasa beli minuman',
  titip_barang: 'Jasa titip barang',
  antar_barang: 'Jasa antar barang',
  jemput_paket: 'Jasa jemput paket',
  kirim_paket: 'Jasa pengiriman paket',
  lainnya: 'Jasa lainnya',
};

export const FEE_LABELS = ['Parkir', 'Tol', 'Biaya khusus', 'Biaya tambahan lainnya'];

// Selama diketik, angka disimpan sebagai teks supaya kolom boleh kosong.
export interface DraftItem { id: string; name: string; qty: string; price: string }
export interface DraftService {
  id: string; type: ServiceType; name: string; outlet: string;
  items: DraftItem[]; serviceFee: string; notes: string;
}
export interface Draft {
  id: string;
  customerName: string; whatsapp: string; address: string; notes: string;
  /** terisi kalau memilih pelanggan lama */
  customerId?: string;
  saveCustomer: boolean;
  services: DraftService[];
  deliveryMode: DeliveryMode;
  distance: string;
  manualFee: string;
  /** hanya dipakai mode otomatis_edit; null = ikut hitungan otomatis */
  editedFee: string | null;
  extraFees: { id: string; label: string; amount: string }[];
  discount: string;
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

export const newItem = (): DraftItem => ({ id: newId(), name: '', qty: '1', price: '' });

export const newService = (type: ServiceType, defaultFee: number): DraftService => ({
  id: newId(), type, name: SERVICE_LABEL[type], outlet: '', items: [], notes: '',
  serviceFee: defaultFee ? String(defaultFee) : '',
});

export const emptyDraft = (): Draft => ({
  id: newId(), customerName: '', whatsapp: '', address: '', notes: '', saveCustomer: true, services: [],
  deliveryMode: 'otomatis_edit', distance: '', manualFee: '', editedFee: null,
  extraFees: [], discount: '',
});

/** "15.000" -> 15000 */
export const toMoney = (text: string) => Number(text.replace(/\D/g, '') || 0);

/** menerima "2,5" maupun "2.5"; hasil NaN kalau bukan angka */
export const toKm = (text: string) => {
  const t = text.trim().replace(',', '.');
  return t === '' ? 0 : /^(\d+(\.\d*)?|\.\d+)$/.test(t) ? Number(t) : NaN;
};

/** Ongkir = Tarif Dasar + (Jarak km x Tarif per km). Jarak kosong = belum dihitung (0). */
export function autoFee(distance: string, s: Settings): number {
  const km = toKm(distance);
  return km > 0 ? Math.round(s.baseFare + km * s.perKmFare) : 0;
}

export function deliveryFee(d: Draft, s: Settings): number {
  if (d.deliveryMode === 'manual') return toMoney(d.manualFee);
  if (d.deliveryMode === 'otomatis_edit' && d.editedFee !== null) return toMoney(d.editedFee);
  return autoFee(d.distance, s);
}

const isBlankItem = (i: DraftItem) => !i.name.trim() && !toMoney(i.price);

export function buildOrder(d: Draft, s: Settings, now: number): Omit<Order, 'number'> {
  return {
    id: d.id,
    customerId: d.customerId,
    customerName: d.customerName.trim(),
    whatsapp: d.whatsapp.trim(),
    address: d.address.trim(),
    notes: d.notes.trim(),
    services: d.services.map((v) => ({
      id: v.id,
      type: v.type,
      name: v.name.trim() || SERVICE_LABEL[v.type],
      outlet: v.outlet.trim(),
      notes: v.notes.trim(),
      serviceFee: toMoney(v.serviceFee),
      items: v.items.filter((i) => !isBlankItem(i)).map((i) => ({
        id: i.id, name: i.name.trim(), qty: toMoney(i.qty), price: toMoney(i.price),
      })),
    })),
    deliveryMode: d.deliveryMode,
    distanceKm: toKm(d.distance) || 0,
    deliveryFee: deliveryFee(d, s),
    extraFees: d.extraFees.filter((f) => toMoney(f.amount) > 0)
      .map((f) => ({ id: f.id, label: f.label, amount: toMoney(f.amount) })),
    discount: toMoney(d.discount),
    status: 'menunggu',
    statusHistory: [{ status: 'menunggu', at: now }],
    createdAt: now,
    updatedAt: now,
  };
}

/** Mengembalikan pesan kesalahan, atau daftar kosong kalau order boleh disimpan. */
export function validate(d: Draft, s: Settings): string[] {
  const errors: string[] = [];
  if (!d.customerName.trim()) errors.push('Nama pelanggan wajib diisi.');
  const digits = d.whatsapp.replace(/\D/g, '');
  if (d.whatsapp.trim() && (!/^[\d+\-\s]+$/.test(d.whatsapp) || digits.length < 9 || digits.length > 15)) {
    errors.push('Nomor WhatsApp tidak valid (9 sampai 15 angka).');
  }
  if (d.services.length === 0) errors.push('Tambahkan minimal satu layanan.');
  d.services.forEach((v, n) => {
    v.items.filter((i) => !isBlankItem(i)).forEach((i) => {
      if (!i.name.trim()) errors.push(`Layanan ${n + 1}: nama barang belum diisi.`);
      if (toMoney(i.qty) < 1) errors.push(`Layanan ${n + 1}: jumlah barang minimal 1.`);
    });
  });
  const km = toKm(d.distance);
  if (Number.isNaN(km)) errors.push('Jarak harus berupa angka, contoh 2,5.');
  const usesAuto = d.deliveryMode === 'otomatis' || (d.deliveryMode === 'otomatis_edit' && d.editedFee === null);
  if (usesAuto && !Number.isNaN(km)) {
    if (!(km > 0)) errors.push('Isi jarak (km) untuk ongkir otomatis, atau pilih Manual.');
    else if (!s.baseFare && !s.perKmFare) errors.push('Tarif ongkir belum diatur. Buka menu Lainnya.');
  }
  if (errors.length === 0) {
    const order = { ...buildOrder(d, s, 0), number: '' };
    if (order.discount > serviceRevenue({ ...order, discount: 0 })) {
      errors.push('Diskon tidak boleh lebih besar dari ongkir + biaya jasa + biaya tambahan.');
    }
    if (!Number.isSafeInteger(goodsTotal(order) + serviceRevenue(order))) {
      errors.push('Angka terlalu besar. Periksa harga dan jumlah.');
    }
  }
  return errors;
}

// Draf disimpan agar tidak hilang saat Anda pindah ke WhatsApp lalu kembali.
const KEY = 'elzan-draf-order';

export function loadDraft(): Draft {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Draft | null;
    if (saved?.id && Array.isArray(saved.services)) return { ...emptyDraft(), ...saved };
  } catch { /* draf rusak diabaikan */ }
  return emptyDraft();
}

export function storeDraft(d: Draft | null): void {
  try {
    if (d) localStorage.setItem(KEY, JSON.stringify(d));
    else localStorage.removeItem(KEY);
  } catch { /* draf hanya pelengkap */ }
}
