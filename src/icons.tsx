// Ikon digambar sendiri (SVG) supaya tidak perlu unduhan tambahan dan tetap jalan offline.
const paths = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  plus: 'M12 5v14M5 12h14',
  wallet: 'M3 7a2 2 0 012-2h12v3M3 7v11a2 2 0 002 2h15V8H5a2 2 0 01-2-1zM16 14h.01',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
};

export type IconName = keyof typeof paths;

export function Icon({ name, className = 'h-6 w-6' }: { name: IconName; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
