// Nomor telepon, kontak HP, dan daftar menu outlet.

/** 0812..., +62 812..., 62812... dan 812... disamakan menjadi 62812... */
export function normalizePhone(text: string): string {
  const d = text.replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('0')) return '62' + d.slice(1);
  return d.startsWith('8') ? '62' + d : d;
}

interface ContactsApi {
  select(props: string[], options?: { multiple: boolean }): Promise<{ name?: string[]; tel?: string[] }[]>;
}
const api = () => (navigator as Navigator & { contacts?: ContactsApi }).contacts;

/** Hanya sebagian browser (umumnya Chrome Android) yang mendukung. */
export const canPickContact = () => typeof api()?.select === 'function';

/** Anda sendiri yang memilih satu kontak; aplikasi tidak membaca seluruh kontak. */
export async function pickContact(): Promise<{ customerName: string; whatsapp: string } | null> {
  const [c] = await api()!.select(['name', 'tel'], { multiple: false });
  return c ? { customerName: c.name?.[0] ?? '', whatsapp: c.tel?.[0] ?? '' } : null;
}

/** Satu baris satu menu: "Seblak = 12000" */
export function parseMenu(text: string): { items: { name: string; price: number }[]; bad: string[] } {
  const items: { name: string; price: number }[] = [];
  const bad: string[] = [];
  for (const line of text.split('\n').map((l) => l.trim()).filter(Boolean)) {
    const match = line.match(/^(.+?)\s*=\s*(?:Rp\s*)?([\d.]+)$/i);
    if (match) items.push({ name: match[1], price: Number(match[2].replace(/\./g, '')) });
    else bad.push(line);
  }
  return { items, bad };
}
