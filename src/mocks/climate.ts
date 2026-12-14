import { addDays, dayOfYear, parseIsoDate, type RegionId, type WeatherDay } from '@/domain/hydrology';

/** Approximate monthly climate normals: [Tmax, Tmin, precipitation mm, rainy days]. */
const NORMALS: Record<RegionId, ReadonlyArray<readonly [number, number, number, number]>> = {
  turkestan: [
    [4, -5, 55, 9],
    [6, -3, 60, 9],
    [13, 3, 75, 11],
    [21, 9, 60, 10],
    [27, 14, 35, 7],
    [33, 18, 12, 3],
    [35, 20, 4, 1],
    [34, 18, 2, 1],
    [28, 12, 5, 2],
    [20, 6, 30, 5],
    [12, 1, 45, 7],
    [6, -3, 55, 9],
  ],
  kyzylorda: [
    [-3, -12, 12, 5],
    [0, -10, 12, 5],
    [9, -1, 15, 5],
    [20, 7, 15, 5],
    [27, 14, 12, 4],
    [33, 19, 6, 2],
    [35, 21, 6, 2],
    [33, 19, 4, 1],
    [26, 11, 4, 1],
    [17, 4, 7, 3],
    [7, -2, 12, 4],
    [-1, -8, 14, 5],
  ],
  almaty: [
    [0, -10, 30, 6],
    [2, -8, 35, 7],
    [9, -1, 60, 10],
    [18, 6, 90, 12],
    [23, 11, 90, 12],
    [28, 15, 55, 9],
    [30, 17, 40, 7],
    [30, 16, 25, 5],
    [24, 10, 25, 5],
    [16, 3, 45, 7],
    [7, -3, 45, 8],
    [1, -7, 35, 7],
  ],
  zhambyl: [
    [2, -8, 30, 6],
    [4, -6, 35, 7],
    [11, 1, 55, 9],
    [19, 7, 55, 9],
    [25, 12, 45, 8],
    [30, 16, 20, 4],
    [33, 18, 12, 3],
    [32, 16, 6, 2],
    [26, 10, 8, 2],
    [18, 4, 30, 5],
    [10, -1, 35, 6],
    [4, -5, 35, 6],
  ],
};

/** Deterministic hash → [0, 1). Same (region, date) always yields the same weather. */
function rand(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  h += h << 13;
  h ^= h >>> 7;
  h += h << 3;
  h ^= h >>> 17;
  h += h << 5;
  return ((h >>> 0) % 1_000_000) / 1_000_000;
}

/** Linear interpolation of normals between month mid-points. */
function normalsFor(region: RegionId, iso: string) {
  const d = parseIsoDate(iso);
  const m = d.getUTCMonth();
  const day = d.getUTCDate();
  const table = NORMALS[region];
  const cur = table[m]!;
  const otherIndex = day >= 15 ? (m + 1) % 12 : (m + 11) % 12;
  const other = table[otherIndex]!;
  const w = Math.abs(day - 15) / 30;
  const mix = (k: 0 | 1 | 2 | 3) => cur[k] * (1 - w) + other[k] * w;
  return { tMax: mix(0), tMin: mix(1), precip: mix(2), rainDays: mix(3) };
}

export function generateDay(region: RegionId, iso: string, forecast: boolean): WeatherDay {
  const n = normalsFor(region, iso);
  const wave = Math.sin(dayOfYear(iso) / 4.3 + region.length) * 2.2; // synoptic variability
  const noise = (rand(`${region}:${iso}:t`) - 0.5) * 4;
  const rainy = rand(`${region}:${iso}:r`) < n.rainDays / 30;
  const amount = rainy ? -Math.log(1 - rand(`${region}:${iso}:a`) * 0.98) * (n.precip / Math.max(1, n.rainDays)) : 0;
  const cooling = rainy ? 3 : 0;
  const tMax = n.tMax + wave + noise - cooling;
  const tMin = Math.min(tMax - 4, n.tMin + wave * 0.6 + noise * 0.5);
  return {
    date: iso,
    tMax: round1(tMax),
    tMin: round1(tMin),
    precipitation: round1(amount),
    forecast,
  };
}

export function generateSeries(region: RegionId, date: string, past: number, future: number): WeatherDay[] {
  const days: WeatherDay[] = [];
  for (let k = -past; k < future; k++) days.push(generateDay(region, addDays(date, k), k >= 0));
  return days;
}

const round1 = (v: number) => Math.round(v * 10) / 10;
