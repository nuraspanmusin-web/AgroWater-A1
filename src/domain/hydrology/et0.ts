import { dayOfYear } from './dates';

const SOLAR_CONSTANT = 0.082; // Gsc, MJ m-2 min-1
const MJ_TO_MM = 0.408; // 1 MJ m-2 day-1 = 0.408 mm day-1 (latent heat of vaporization)

const deg2rad = (deg: number) => (deg * Math.PI) / 180;

/**
 * Extraterrestrial radiation Ra, MJ m-2 day-1 — FAO-56 eq. 21–25.
 * @param latitudeDeg latitude in decimal degrees (south negative)
 * @param doy day of year J
 */
export function extraterrestrialRadiation(latitudeDeg: number, doy: number): number {
  const phi = deg2rad(latitudeDeg);
  const dr = 1 + 0.033 * Math.cos(((2 * Math.PI) / 365) * doy); // inverse relative Earth–Sun distance
  const delta = 0.409 * Math.sin(((2 * Math.PI) / 365) * doy - 1.39); // solar declination
  const ws = Math.acos(Math.max(-1, Math.min(1, -Math.tan(phi) * Math.tan(delta)))); // sunset hour angle
  return ((24 * 60) / Math.PI) * SOLAR_CONSTANT * dr * (ws * Math.sin(phi) * Math.sin(delta) + Math.cos(phi) * Math.cos(delta) * Math.sin(ws));
}

/**
 * Reference evapotranspiration ET0 by Hargreaves–Samani (FAO-56 eq. 52), mm/day.
 * Chosen because it needs only air temperature — the data that is reliably available
 * from regional meteorological stations (Kazhydromet) — unlike full Penman–Monteith.
 */
export function et0Hargreaves(tMax: number, tMin: number, latitudeDeg: number, isoDate: string): number {
  const tMean = (tMax + tMin) / 2;
  const ra = extraterrestrialRadiation(latitudeDeg, dayOfYear(isoDate));
  const value = 0.0023 * (tMean + 17.8) * Math.sqrt(Math.max(0, tMax - tMin)) * ra * MJ_TO_MM;
  return Math.max(0, value);
}

/**
 * Effective precipitation Pe, mm/day — fixed-percentage method:
 * small events (≤ 5 mm) are lost to interception and evaporation, larger ones are 80 % effective.
 */
export function effectivePrecipitation(precipitation: number): number {
  return precipitation > 5 ? 0.8 * precipitation : 0;
}
