import { computeFieldDemand, CROPS, et0Hargreaves, type AllocationItem, type Field, type FieldDemand, type RegionId } from '@/domain/hydrology';
import type { WeatherResponse } from '@/shared/api';

export interface AllocationInputs {
  fields: readonly Field[];
  weatherByRegion: Partial<Record<RegionId, WeatherResponse>>;
  horizonDays: number;
}

/** Translates fields + forecast into optimisation items (demand d_i, Ky, D_i, Ym, price). */
export function buildAllocationItems({ fields, weatherByRegion, horizonDays }: AllocationInputs) {
  const items: AllocationItem[] = [];
  const demands: Record<string, FieldDemand> = {};
  const missing = new Set<RegionId>();

  for (const field of fields) {
    const weather = weatherByRegion[field.region];
    if (!weather) {
      missing.add(field.region);
      continue;
    }
    const horizon = weather.days.filter((d) => d.forecast).slice(0, horizonDays);
    // Representative ET0 of the whole observation + forecast window for the seasonal ETm estimate.
    const meanEt0 = weather.days.reduce((a, d) => a + et0Hargreaves(d.tMax, d.tMin, weather.latitude, d.date), 0) / Math.max(1, weather.days.length);
    const demand = computeFieldDemand(field, horizon, weather.latitude, meanEt0);
    const crop = CROPS[field.crop];
    demands[field.id] = demand;
    items.push({
      fieldId: field.id,
      name: field.name,
      area: field.area,
      priority: field.priority,
      demand: demand.volume,
      irrigationDependency: demand.irrigationDependency,
      ky: crop.ky,
      potentialYieldT: crop.potentialYield * field.area,
      pricePerTonne: crop.pricePerTonne,
    });
  }
  return { items, demands, missingRegions: [...missing] };
}
