// Bentuk semua data aplikasi. Semua nominal uang = bilangan bulat Rupiah.
// Semua waktu = angka milidetik (Date.now()).

export type ServiceType =
  | 'beli_makanan' | 'beli_minuman' | 'titip_barang' | 'antar_barang'
  | 'jemput_paket' | 'kirim_paket' | 'lainnya';

export type OrderStatus =
  | 'menunggu' | 'diproses' | 'siap_diantar' | 'diantar' | 'selesai' | 'dibatalkan';

export interface Item { id: string; name: string; qty: number; price: number }

export interface Service {
  id: string;
  type: ServiceType;
  name: string;
  outlet: string;
  items: Item[];
  serviceFee: number;
  notes: string;
}

export interface ExtraFee { id: string; label: string; amount: number }

export type DeliveryMode = 'otomatis' | 'manual' | 'otomatis_edit';

export interface Order {
  id: string;
  number: string;
  customerId?: string;
  customerName: string;
  whatsapp: string;
  address: string;
  notes: string;
  services: Service[];
  distanceKm: number;
  deliveryMode?: DeliveryMode;
  deliveryFee: number;
  extraFees: ExtraFee[];
  discount: number;
  status: OrderStatus;
  statusHistory: { status: OrderStatus; at: number }[];
  createdAt: number;
  updatedAt: number;
  completedAt?: number;
  /** diisi saat uang belanja sudah dipertanggungjawabkan (Fase 4) */
  goodsSettledAt?: number;
}

export interface Payment {
  id: string;
  orderId: string;
  kind: 'bayar' | 'refund';
  method: 'tunai' | 'transfer';
  isDp: boolean;
  /** uang yang benar-benar diterima/dikembalikan, tidak termasuk kembalian */
  amount: number;
  at: number;
  note: string;
}

export type ExpenseCategory = 'bensin' | 'parkir' | 'makan' | 'perawatan' | 'pulsa' | 'lainnya';

export interface Expense {
  id: string;
  category: ExpenseCategory;
  amount: number;
  note: string;
  at: number;
}

export interface Customer {
  id: string; name: string; whatsapp: string; address: string; notes: string; createdAt: number;
}

export interface Outlet {
  id: string; name: string; category: string; address: string; phone: string; notes: string;
  menu: { name: string; price: number }[];
}

export interface Settings {
  id: 'utama';
  businessName: string;
  businessWhatsapp: string;
  businessAddress: string;
  baseFare: number;
  perKmFare: number;
  defaultServiceFee: number;
  orderPrefix: string;
}
