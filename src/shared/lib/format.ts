const nf = (digits = 0) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: digits, minimumFractionDigits: 0 });

export type VolumeUnit = 'm3' | 'thousandM3';

export const formatNumber = (value: number, digits = 0) => nf(digits).format(Number.isFinite(value) ? value : 0);

export const formatPercent = (share: number, digits = 0) => `${formatNumber(share * 100, digits)} %`;

export function formatVolume(m3: number, unit: VolumeUnit = 'thousandM3'): string {
  return unit === 'm3' ? `${formatNumber(m3)} м³` : `${formatNumber(m3 / 1000, 1)} тыс. м³`;
}

export function formatMoney(kzt: number): string {
  const abs = Math.abs(kzt);
  if (abs >= 1e9) return `${formatNumber(kzt / 1e9, 2)} млрд ₸`;
  if (abs >= 1e6) return `${formatNumber(kzt / 1e6, 1)} млн ₸`;
  return `${formatNumber(kzt)} ₸`;
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }): string {
  return new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString('ru-RU', { ...opts, timeZone: 'UTC' });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function timeAgo(iso: string, now = Date.now()): string {
  const sec = Math.round((now - new Date(iso).getTime()) / 1000);
  if (sec < 60) return 'только что';
  if (sec < 3600) return `${Math.floor(sec / 60)} мин назад`;
  if (sec < 86_400) return `${Math.floor(sec / 3600)} ч назад`;
  return formatDateTime(iso);
}
