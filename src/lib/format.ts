const BULAN_PENDEK = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const HARI_PENDEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const HARI_PANJANG = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

/** Parse YYYY-MM-DD as a local calendar date without timezone shift (SRS BR-02). */
export function parseIsoDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** Format YYYY-MM-DD -> "22 Des 2026" (DESIGN.md 4) */
export function formatTanggal(isoDate: string): string {
  if (!isoDate) return '—';
  const dt = parseIsoDate(isoDate);
  return `${dt.getDate()} ${BULAN_PENDEK[dt.getMonth()]} ${dt.getFullYear()}`;
}

/** Format YYYY-MM-DD -> "Sel, 22 Des 2026" */
export function formatHariTanggal(isoDate: string, longDay = false): string {
  if (!isoDate) return '—';
  const dt = parseIsoDate(isoDate);
  const hari = longDay ? HARI_PANJANG[dt.getDay()] : HARI_PENDEK[dt.getDay()];
  return `${hari}, ${dt.getDate()} ${BULAN_PENDEK[dt.getMonth()]} ${dt.getFullYear()}`;
}

/** Format date range -> "24–26 Des 2026" or "30 Des 2026–2 Jan 2027" */
export function formatRentangTanggal(startIso: string, endIso: string): string {
  if (!startIso) return '—';
  if (!endIso || startIso === endIso) return formatTanggal(startIso);
  const s = parseIsoDate(startIso);
  const e = parseIsoDate(endIso);
  if (s.getFullYear() === e.getFullYear() && s.getMonth() === e.getMonth()) {
    return `${s.getDate()}–${e.getDate()} ${BULAN_PENDEK[s.getMonth()]} ${s.getFullYear()}`;
  }
  if (s.getFullYear() === e.getFullYear()) {
    return `${s.getDate()} ${BULAN_PENDEK[s.getMonth()]}–${e.getDate()} ${BULAN_PENDEK[e.getMonth()]} ${s.getFullYear()}`;
  }
  return `${formatTanggal(startIso)}–${formatTanggal(endIso)}`;
}

/** Format HH:mm -> "09.00 WIB" (DESIGN.md 4) */
export function formatJam(hhmm?: string, withZone = true): string {
  if (!hhmm) return '—';
  const normalized = hhmm.replace(':', '.');
  return withZone ? `${normalized} WIB` : normalized;
}

/** Format integer IDR -> "Rp499.000" (DESIGN.md 4) */
export function formatRupiah(amount: number): string {
  const formatted = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `Rp${formatted}`;
}

/** Format worked minutes -> "7 jam 51 mnt" */
export function formatDurasiMenit(minutes: number): string {
  if (minutes <= 0) return '0 mnt';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} mnt`;
  if (m === 0) return `${h} jam`;
  return `${h} jam ${m} mnt`;
}

/** Days remaining from reference date (YYYY-MM-DD) to target date (YYYY-MM-DD) */
export function daysUntil(targetIso: string, referenceIso: string): number {
  const target = parseIsoDate(targetIso).getTime();
  const ref = parseIsoDate(referenceIso).getTime();
  return Math.round((target - ref) / (1000 * 60 * 60 * 24));
}
