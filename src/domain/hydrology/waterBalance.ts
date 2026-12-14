import { CROPS, IRRIGATION, SOILS } from './catalog';
import { cropPhase } from './cropCoefficient';
import { effectivePrecipitation, et0Hargreaves } from './et0';
import type { Field, GrowthStage, WeatherDay } from './types';

export interface RootZone {
  /** Rooting depth, m */
  zr: number;
  /** Total available water TAW, mm — FAO-56 eq. 82 */
  taw: number;
  /** Readily available water RAW, mm — FAO-56 eq. 83 */
  raw: number;
  depletionFraction: number;
}

export function rootZone(field: Pick<Field, 'crop' | 'soil'>): RootZone {
  const crop = CROPS[field.crop];
  const soil = SOILS[field.soil];
  const taw = 1000 * (soil.fieldCapacity - soil.wiltingPoint) * crop.rootDepth;
  return { zr: crop.rootDepth, taw, raw: crop.depletionFraction * taw, depletionFraction: crop.depletionFraction };
}

/** Root-zone depletion Dr (mm) from volumetric moisture θ; 0 = field capacity, TAW = wilting point. */
export function depletionFromMoisture(field: Pick<Field, 'crop' | 'soil' | 'soilMoisture'>): number {
  const soil = SOILS[field.soil];
  const { zr, taw } = rootZone(field);
  return clamp(1000 * (soil.fieldCapacity - field.soilMoisture) * zr, 0, taw);
}

/** Water stress coefficient Ks — FAO-56 eq. 84. */
export function stressCoefficient(depletion: number, zone: RootZone): number {
  if (depletion <= zone.raw) return 1;
  const ks = (zone.taw - depletion) / ((1 - zone.depletionFraction) * zone.taw);
  return clamp(ks, 0, 1);
}

export type MoistureStatus = 'optimal' | 'attention' | 'stress';

export interface SoilWaterState extends RootZone {
  depletion: number;
  ks: number;
  /** Share of TAW still available to the crop, 0..1 */
  availableShare: number;
  status: MoistureStatus;
}

/** Snapshot of the field's current soil water state. */
export function soilWaterState(field: Pick<Field, 'crop' | 'soil' | 'soilMoisture'>): SoilWaterState {
  const zone = rootZone(field);
  const depletion = depletionFromMoisture(field);
  const ks = stressCoefficient(depletion, zone);
  const status: MoistureStatus = depletion > zone.raw ? 'stress' : depletion > 0.7 * zone.raw ? 'attention' : 'optimal';
  return { ...zone, depletion, ks, availableShare: 1 - depletion / zone.taw, status };
}

export interface BalanceDay {
  date: string;
  forecast: boolean;
  stage: GrowthStage;
  et0: number;
  kc: number;
  /** Crop ET under standard conditions ETc = Kc·ET0 */
  etc: number;
  /** Actual ET under water stress ETa = Ks·ETc */
  eta: number;
  pe: number;
  /** Net irrigation depth applied, mm */
  irrigationNet: number;
  /** Gross irrigation depth (net / efficiency), mm */
  irrigationGross: number;
  /** Root-zone depletion at the end of the day, mm */
  depletion: number;
  raw: number;
  taw: number;
  ks: number;
}

export interface SimulationOptions {
  /** 'none' — rain-fed scenario; 'auto' — refill to field capacity when Dr exceeds RAW */
  policy: 'none' | 'auto';
  latitude: number;
}

/**
 * Daily root-zone water balance — FAO-56 eq. 85 (runoff and capillary rise neglected,
 * deep percolation = water above field capacity).
 *   Dr,i = Dr,i-1 − Pe,i − Ii + ETa,i
 */
export function simulateWaterBalance(field: Field, weather: readonly WeatherDay[], options: SimulationOptions): BalanceDay[] {
  const zone = rootZone(field);
  const efficiency = IRRIGATION[field.irrigation].efficiency;
  let depletion = depletionFromMoisture(field);

  return weather.map((day) => {
    const phase = cropPhase(field.crop, field.plantingDate, day.date);
    const et0 = et0Hargreaves(day.tMax, day.tMin, options.latitude, day.date);
    const etc = phase.kc * et0;
    const ks = stressCoefficient(depletion, zone);
    const eta = ks * etc;
    const pe = effectivePrecipitation(day.precipitation);

    let next = depletion - pe + eta;
    let irrigationNet = 0;
    if (options.policy === 'auto' && phase.stage !== 'offSeason' && next > zone.raw) {
      irrigationNet = next;
      next = 0;
    }
    depletion = clamp(next, 0, zone.taw);

    return {
      date: day.date,
      forecast: day.forecast,
      stage: phase.stage,
      et0,
      kc: phase.kc,
      etc,
      eta,
      pe,
      irrigationNet,
      irrigationGross: irrigationNet / efficiency,
      depletion,
      raw: zone.raw,
      taw: zone.taw,
      ks,
    };
  });
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
