import type { CropParams, CropType, IrrigationMethod, IrrigationParams, RegionId, RegionParams, SoilParams, SoilType } from './types';

/**
 * Reference parameters.
 * Sources: FAO Irrigation & Drainage Paper 56 (Allen et al., 1998) — Tables 11, 12, 19, 22;
 * FAO Paper 33 / 66 (Doorenbos & Kassam, 1979; Steduto et al., 2012) — yield response factors Ky.
 * Prices are indicative values for demonstration (KZT/t) and are editable in a real deployment.
 */
export const CROPS: Record<CropType, CropParams> = {
  wheat: {
    name: 'Пшеница',
    kcIni: 0.7,
    kcMid: 1.15,
    kcEnd: 0.3,
    stageDays: [20, 25, 60, 30],
    rootDepth: 1.5,
    depletionFraction: 0.55,
    ky: 1.05,
    potentialYield: 5,
    pricePerTonne: 105_000,
    color: '#d4a017',
  },
  maize: {
    name: 'Кукуруза',
    kcIni: 0.3,
    kcMid: 1.2,
    kcEnd: 0.6,
    stageDays: [25, 40, 45, 30],
    rootDepth: 1.2,
    depletionFraction: 0.55,
    ky: 1.25,
    potentialYield: 9,
    pricePerTonne: 85_000,
    color: '#f59e0b',
  },
  cotton: {
    name: 'Хлопчатник',
    kcIni: 0.35,
    kcMid: 1.18,
    kcEnd: 0.6,
    stageDays: [30, 50, 55, 45],
    rootDepth: 1.4,
    depletionFraction: 0.65,
    ky: 0.85,
    potentialYield: 3.5,
    pricePerTonne: 260_000,
    color: '#a78bfa',
  },
  rice: {
    name: 'Рис',
    kcIni: 1.05,
    kcMid: 1.2,
    kcEnd: 0.75,
    stageDays: [30, 30, 60, 30],
    rootDepth: 0.6,
    depletionFraction: 0.2,
    ky: 1.2,
    potentialYield: 6,
    pricePerTonne: 150_000,
    color: '#22c55e',
  },
  alfalfa: {
    name: 'Люцерна',
    kcIni: 0.4,
    kcMid: 0.95,
    kcEnd: 0.9,
    stageDays: [10, 30, 25, 10],
    rootDepth: 1.5,
    depletionFraction: 0.55,
    ky: 1.1,
    potentialYield: 12,
    pricePerTonne: 45_000,
    color: '#10b981',
  },
  potato: {
    name: 'Картофель',
    kcIni: 0.5,
    kcMid: 1.15,
    kcEnd: 0.75,
    stageDays: [25, 30, 45, 30],
    rootDepth: 0.5,
    depletionFraction: 0.35,
    ky: 1.1,
    potentialYield: 30,
    pricePerTonne: 110_000,
    color: '#b45309',
  },
  sunflower: {
    name: 'Подсолнечник',
    kcIni: 0.35,
    kcMid: 1.05,
    kcEnd: 0.35,
    stageDays: [25, 35, 45, 25],
    rootDepth: 1.0,
    depletionFraction: 0.45,
    ky: 0.95,
    potentialYield: 2.5,
    pricePerTonne: 190_000,
    color: '#eab308',
  },
};

export const SOILS: Record<SoilType, SoilParams> = {
  sand: { name: 'Песок', fieldCapacity: 0.12, wiltingPoint: 0.04 },
  sandyLoam: { name: 'Супесь', fieldCapacity: 0.2, wiltingPoint: 0.08 },
  loam: { name: 'Суглинок', fieldCapacity: 0.27, wiltingPoint: 0.12 },
  clay: { name: 'Глина', fieldCapacity: 0.36, wiltingPoint: 0.22 },
};

export const IRRIGATION: Record<IrrigationMethod, IrrigationParams> = {
  drip: { name: 'Капельное', efficiency: 0.9 },
  sprinkler: { name: 'Дождевание', efficiency: 0.75 },
  furrow: { name: 'По бороздам', efficiency: 0.6 },
  flood: { name: 'Затопление', efficiency: 0.5 },
};

export const REGIONS: Record<RegionId, RegionParams> = {
  turkestan: { name: 'Туркестанская обл.', latitude: 41.3 },
  kyzylorda: { name: 'Кызылординская обл.', latitude: 44.85 },
  almaty: { name: 'Алматинская обл.', latitude: 43.6 },
  zhambyl: { name: 'Жамбылская обл.', latitude: 42.9 },
};

export const CROP_TYPES = Object.keys(CROPS) as CropType[];
export const SOIL_TYPES = Object.keys(SOILS) as SoilType[];
export const IRRIGATION_METHODS = Object.keys(IRRIGATION) as IrrigationMethod[];
export const REGION_IDS = Object.keys(REGIONS) as RegionId[];
