import { CROPS, IRRIGATION } from './catalog';
import { cropPhase } from './cropCoefficient';
import { effectivePrecipitation, et0Hargreaves } from './et0';
import type { Field, WeatherDay } from './types';
import { depletionFromMoisture, rootZone } from './waterBalance';

export interface FieldDemand {
  fieldId: string;
  /** Maximum crop evapotranspiration over the horizon ΣETc = ETm, mm */
  etm: number;
  /** Σ effective precipitation, mm */
  pe: number;
  /** Soil water that can still be used without stress at the start (RAW − Dr0)+, mm */
  usableSoilWater: number;
  /** Net irrigation requirement NIR, mm */
  netMm: number;
  /** Gross irrigation requirement (NIR / Ea), mm */
  grossMm: number;
  /** Gross water volume at the field head, m³ (1 mm over 1 ha = 10 m³) */
  volume: number;
  /** Seasonal maximum crop ET (approximation), mm */
  seasonEtm: number;
  /**
   * NIR_h / ETm,season — share of the SEASONAL crop water use that is at risk if the
   * horizon requirement is not supplied. Ky in FAO-33 relates yield to the seasonal ET
   * deficit, so the horizon deficit must be normalised by seasonal ETm.
   */
  irrigationDependency: number;
}

/**
 * Seasonal maximum crop evapotranspiration ETm = Σ Kc(t)·ET0 over the whole season,
 * approximated with a representative mean ET0 (the observed + forecast window).
 */
export function seasonalEtm(crop: Field['crop'], meanEt0: number): number {
  const p = CROPS[crop];
  const [lIni, lDev, lMid, lLate] = p.stageDays;
  const kcDays = lIni * p.kcIni + (lDev * (p.kcIni + p.kcMid)) / 2 + lMid * p.kcMid + (lLate * (p.kcMid + p.kcEnd)) / 2;
  return kcDays * meanEt0;
}

/**
 * Irrigation water requirement of a field for the planning horizon.
 *   NIR = max(0, ΣETc − ΣPe − (RAW − Dr0)⁺)
 *   GIR = NIR / Ea;  V = 10 · GIR · A
 * @param meanEt0 representative ET0 for the seasonal ETm estimate (defaults to the horizon mean)
 */
export function computeFieldDemand(field: Field, horizon: readonly WeatherDay[], latitude: number, meanEt0?: number): FieldDemand {
  let etm = 0;
  let pe = 0;
  let et0Sum = 0;
  for (const day of horizon) {
    const { kc } = cropPhase(field.crop, field.plantingDate, day.date);
    const et0 = et0Hargreaves(day.tMax, day.tMin, latitude, day.date);
    et0Sum += et0;
    etm += kc * et0;
    pe += effectivePrecipitation(day.precipitation);
  }
  const seasonEtm = seasonalEtm(field.crop, meanEt0 ?? (horizon.length ? et0Sum / horizon.length : 0));
  const zone = rootZone(field);
  const usableSoilWater = Math.max(0, zone.raw - depletionFromMoisture(field));
  const netMm = etm > 0 ? Math.max(0, etm - pe - usableSoilWater) : 0;
  const grossMm = netMm / IRRIGATION[field.irrigation].efficiency;
  return {
    fieldId: field.id,
    etm,
    pe,
    usableSoilWater,
    netMm,
    grossMm,
    volume: grossMm * 10 * field.area,
    seasonEtm,
    irrigationDependency: seasonEtm > 0 ? Math.min(1, netMm / seasonEtm) : 0,
  };
}

/** Potential economics of a field (no water stress). */
export function potentialProduction(field: Pick<Field, 'crop' | 'area'>) {
  const crop = CROPS[field.crop];
  const yieldT = crop.potentialYield * field.area;
  return { yieldT, revenue: yieldT * crop.pricePerTonne };
}
