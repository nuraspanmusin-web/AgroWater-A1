/**
 * Domain model of an irrigated agro-system.
 * Pure TypeScript — no framework dependencies (Clean Architecture "entities" layer).
 */

export type CropType = 'wheat' | 'maize' | 'cotton' | 'rice' | 'alfalfa' | 'potato' | 'sunflower';
export type SoilType = 'sand' | 'sandyLoam' | 'loam' | 'clay';
export type IrrigationMethod = 'drip' | 'sprinkler' | 'furrow' | 'flood';
export type GrowthStage = 'initial' | 'development' | 'mid' | 'late' | 'offSeason';
export type RegionId = 'turkestan' | 'kyzylorda' | 'almaty' | 'zhambyl';

export interface CropParams {
  /** Display name */
  name: string;
  /** FAO-56 Table 12 crop coefficients */
  kcIni: number;
  kcMid: number;
  kcEnd: number;
  /** Lengths of growth stages, days (FAO-56 Table 11): initial, development, mid, late */
  stageDays: readonly [number, number, number, number];
  /** Maximum effective rooting depth Zr, m (FAO-56 Table 22) */
  rootDepth: number;
  /** Soil water depletion fraction for no stress p (FAO-56 Table 22) */
  depletionFraction: number;
  /** Seasonal yield response factor Ky (FAO Irrigation & Drainage Paper 33/66) */
  ky: number;
  /** Potential (maximum) yield Ym, t/ha */
  potentialYield: number;
  /** Indicative farm-gate price, KZT per tonne */
  pricePerTonne: number;
  /** Chart color token */
  color: string;
}

export interface SoilParams {
  name: string;
  /** Volumetric water content at field capacity θFC, m³/m³ */
  fieldCapacity: number;
  /** Volumetric water content at wilting point θWP, m³/m³ */
  wiltingPoint: number;
}

export interface IrrigationParams {
  name: string;
  /** Application efficiency Ea (0..1) */
  efficiency: number;
}

export interface RegionParams {
  name: string;
  /** Latitude, decimal degrees (north positive) */
  latitude: number;
}

/** Agricultural field — the main aggregate of the domain. */
export interface Field {
  id: string;
  name: string;
  region: RegionId;
  crop: CropType;
  soil: SoilType;
  irrigation: IrrigationMethod;
  /** Area, hectares */
  area: number;
  /** ISO date (yyyy-mm-dd) of planting / start of season */
  plantingDate: string;
  /** Current volumetric soil moisture in root zone θ, m³/m³ */
  soilMoisture: number;
  /** Water-user priority (1 = highest) used by priority-based allocation */
  priority: 1 | 2 | 3;
  createdAt: string;
  updatedAt: string;
}

export interface WeatherDay {
  /** ISO date yyyy-mm-dd */
  date: string;
  tMax: number;
  tMin: number;
  /** Precipitation, mm */
  precipitation: number;
  /** true for forecast days (date > simulation date) */
  forecast: boolean;
}
