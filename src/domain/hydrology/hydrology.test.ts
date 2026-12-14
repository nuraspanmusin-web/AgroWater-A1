import { describe, expect, it } from 'vitest';
import {
  allocate,
  ALL_STRATEGIES,
  compareStrategies,
  computeFieldDemand,
  cropPhase,
  dayOfYear,
  effectivePrecipitation,
  et0Hargreaves,
  extraterrestrialRadiation,
  jainIndex,
  quotaSweep,
  rootZone,
  simulateWaterBalance,
  soilWaterState,
  stressCoefficient,
  type AllocationItem,
  type Field,
  type WeatherDay,
} from './index';

const field: Field = {
  id: 'f1',
  name: 'Test',
  region: 'turkestan',
  crop: 'cotton',
  soil: 'loam',
  irrigation: 'furrow',
  area: 100,
  plantingDate: '2026-04-20',
  soilMoisture: 0.2,
  priority: 1,
  createdAt: '',
  updatedAt: '',
};

const hotDays = (start: string, n: number): WeatherDay[] =>
  Array.from({ length: n }, (_, k) => ({
    date: `2026-07-${String(Number(start.slice(8)) + k).padStart(2, '0')}`,
    tMax: 36,
    tMin: 19,
    precipitation: 0,
    forecast: true,
  }));

describe('FAO-56 radiation and ET0', () => {
  it('reproduces FAO-56 Example 8: Ra at 20°S on 3 September ≈ 32.2 MJ/m²/day', () => {
    expect(dayOfYear('2026-09-03')).toBe(246);
    expect(extraterrestrialRadiation(-20, 246)).toBeCloseTo(32.2, 1);
  });

  it('gives a plausible summer ET0 for southern Kazakhstan (6–9 mm/day)', () => {
    const et0 = et0Hargreaves(36, 19, 41.3, '2026-07-15');
    expect(et0).toBeGreaterThan(6);
    expect(et0).toBeLessThan(9);
  });

  it('never returns negative ET0', () => {
    expect(et0Hargreaves(-10, -12, 50, '2026-01-10')).toBeGreaterThanOrEqual(0);
  });

  it('treats small rainfall events as ineffective', () => {
    expect(effectivePrecipitation(4)).toBe(0);
    expect(effectivePrecipitation(10)).toBeCloseTo(8);
  });
});

describe('crop coefficient curve', () => {
  it('follows the four FAO stages', () => {
    expect(cropPhase('maize', '2026-05-01', '2026-05-05')).toMatchObject({ stage: 'initial', kc: 0.3 });
    expect(cropPhase('maize', '2026-05-01', '2026-07-20').stage).toBe('mid');
    expect(cropPhase('maize', '2026-05-01', '2026-04-01').stage).toBe('offSeason');
    const dev = cropPhase('maize', '2026-05-01', '2026-06-15');
    expect(dev.stage).toBe('development');
    expect(dev.kc).toBeGreaterThan(0.3);
    expect(dev.kc).toBeLessThan(1.2);
  });
});

describe('root-zone water balance', () => {
  it('computes TAW and RAW from soil and crop', () => {
    const zone = rootZone(field);
    expect(zone.taw).toBeCloseTo(1000 * (0.27 - 0.12) * 1.4);
    expect(zone.raw).toBeCloseTo(zone.taw * 0.65);
  });

  it('Ks = 1 below RAW and decreases linearly to 0 at TAW', () => {
    const zone = rootZone(field);
    expect(stressCoefficient(zone.raw * 0.5, zone)).toBe(1);
    expect(stressCoefficient(zone.taw, zone)).toBe(0);
  });

  it('classifies a dry field as stressed', () => {
    expect(soilWaterState({ ...field, soilMoisture: 0.13 }).status).toBe('stress');
    expect(soilWaterState({ ...field, soilMoisture: 0.27 }).status).toBe('optimal');
  });

  it('auto policy keeps depletion within RAW, rain-fed scenario accumulates stress', () => {
    const weather = hotDays('2026-07-01', 20);
    const auto = simulateWaterBalance(field, weather, { policy: 'auto', latitude: 41.3 });
    const none = simulateWaterBalance(field, weather, { policy: 'none', latitude: 41.3 });
    expect(auto.every((d) => d.depletion <= d.raw + 1e-9)).toBe(true);
    expect(auto.some((d) => d.irrigationNet > 0)).toBe(true);
    expect(none.at(-1)!.ks).toBeLessThan(1);
    expect(none.every((d) => d.irrigationNet === 0)).toBe(true);
  });
});

describe('irrigation demand', () => {
  it('is positive in a hot dry period and scales with area', () => {
    const weather = hotDays('2026-07-01', 10);
    const d1 = computeFieldDemand(field, weather, 41.3);
    const d2 = computeFieldDemand({ ...field, area: 200 }, weather, 41.3);
    expect(d1.volume).toBeGreaterThan(0);
    expect(d2.volume).toBeCloseTo(2 * d1.volume);
    expect(d1.grossMm).toBeCloseTo(d1.netMm / 0.6);
  });

  it('is zero outside the growing season', () => {
    const weather = hotDays('2026-07-01', 10);
    expect(computeFieldDemand({ ...field, plantingDate: '2025-01-01' }, weather, 41.3).volume).toBe(0);
  });
});

describe('water allocation strategies', () => {
  const items: AllocationItem[] = [
    { fieldId: 'a', name: 'A', area: 100, priority: 2, demand: 50_000, irrigationDependency: 0.8, ky: 0.85, potentialYieldT: 350, pricePerTonne: 260_000 },
    { fieldId: 'b', name: 'B', area: 80, priority: 1, demand: 60_000, irrigationDependency: 0.9, ky: 1.25, potentialYieldT: 720, pricePerTonne: 85_000 },
    { fieldId: 'c', name: 'C', area: 50, priority: 3, demand: 30_000, irrigationDependency: 0.7, ky: 1.1, potentialYieldT: 600, pricePerTonne: 45_000 },
  ];
  const totalDemand = 140_000;

  it.each(ALL_STRATEGIES)('%s never exceeds quota nor field demand', (strategy) => {
    const r = allocate(items, 70_000, strategy);
    expect(r.totalAllocated).toBeLessThanOrEqual(70_000 + 1e-6);
    r.fields.forEach((f) => expect(f.allocated).toBeLessThanOrEqual(f.demand + 1e-6));
  });

  it.each(ALL_STRATEGIES)('%s satisfies everyone when quota ≥ total demand', (strategy) => {
    const r = allocate(items, totalDemand * 1.2, strategy);
    r.fields.forEach((f) => expect(f.coverage).toBeCloseTo(1));
    expect(r.totalRevenueLoss).toBeCloseTo(0);
  });

  it('optimal strategy dominates all heuristics for any quota', () => {
    for (const share of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      const results = compareStrategies(items, totalDemand * share, 'revenue');
      const best = results.find((r) => r.strategy === 'optimal')!;
      results.forEach((r) => expect(best.totalRevenue).toBeGreaterThanOrEqual(r.totalRevenue - 1e-6));
    }
  });

  it('priority strategy serves priority 1 first', () => {
    const r = allocate(items, 60_000, 'priority');
    expect(r.fields.find((f) => f.fieldId === 'b')!.coverage).toBeCloseTo(1);
    expect(r.fields.find((f) => f.fieldId === 'c')!.allocated).toBe(0);
  });

  it('proportional strategy gives equal coverage (perfect fairness)', () => {
    const r = allocate(items, 70_000, 'proportional');
    expect(r.fairness).toBeCloseTo(1);
    r.fields.forEach((f) => expect(f.coverage).toBeCloseTo(0.5));
  });

  it('equal-per-hectare strategy uses the full quota when demand exceeds it', () => {
    const r = allocate(items, 70_000, 'equalPerHectare');
    expect(r.totalAllocated).toBeCloseTo(70_000);
  });

  it('production curve is monotone non-decreasing', () => {
    const sweep = quotaSweep(items, 'revenue', 8);
    for (let k = 1; k < sweep.length; k++) {
      ALL_STRATEGIES.forEach((s) => expect(sweep[k]!.values[s]).toBeGreaterThanOrEqual(sweep[k - 1]!.values[s] - 1e-6));
    }
  });

  it('Jain index is 1 for equal values and 1/n for a single winner', () => {
    expect(jainIndex([0.5, 0.5, 0.5])).toBeCloseTo(1);
    expect(jainIndex([1, 0, 0, 0])).toBeCloseTo(0.25);
  });
});
