import { computeFieldDemand, CROPS, et0Hargreaves, REGIONS, soilWaterState, type CropType, type Field, type RegionId } from '@/domain/hydrology';
import type { IrrigationTask, WeatherResponse } from '@/shared/api';

export interface DashboardInputs {
  fields: readonly Field[];
  weatherByRegion: Partial<Record<RegionId, WeatherResponse>>;
  tasks: readonly IrrigationTask[];
  simulationDate: string;
  horizonDays: number;
}

/**
 * Pure analytics model (no React, no Redux): aggregates data of several features
 * into dashboard metrics. Trivially unit-testable and reusable (e.g. in a PDF report).
 */
export function buildDashboardModel({ fields, weatherByRegion, tasks, simulationDate, horizonDays }: DashboardInputs) {
  const waterStates = fields.map((f) => ({ field: f, water: soilWaterState(f) }));

  // Demand per field over the horizon
  const demandByField = new Map<string, number>();
  for (const f of fields) {
    const w = weatherByRegion[f.region];
    if (!w) continue;
    demandByField.set(f.id, computeFieldDemand(f, w.days.filter((d) => d.forecast).slice(0, horizonDays), w.latitude).volume);
  }

  const byCrop = new Map<CropType, { volume: number; area: number }>();
  for (const f of fields) {
    const entry = byCrop.get(f.crop) ?? { volume: 0, area: 0 };
    entry.volume += demandByField.get(f.id) ?? 0;
    entry.area += f.area;
    byCrop.set(f.crop, entry);
  }

  // ET0 time series per region
  const regions = Object.keys(weatherByRegion) as RegionId[];
  const dates = weatherByRegion[regions[0]!]?.days.map((d) => d.date) ?? [];
  const et0Series = dates.map((date, i) => {
    const row: Record<string, number | string | boolean> = { date };
    for (const r of regions) {
      const w = weatherByRegion[r]!;
      const d = w.days[i];
      if (d) {
        row[r] = Math.round(et0Hargreaves(d.tMax, d.tMin, w.latitude, d.date) * 100) / 100;
        row.forecast = d.forecast;
      }
    }
    return row;
  });

  const todayEt0 = (() => {
    let num = 0;
    let den = 0;
    for (const f of fields) {
      const w = weatherByRegion[f.region];
      const d = w?.days.find((x) => x.date === simulationDate);
      if (w && d) {
        num += et0Hargreaves(d.tMax, d.tMin, w.latitude, d.date) * f.area;
        den += f.area;
      }
    }
    return den ? num / den : 0;
  })();

  const rainForecast = regions.reduce((acc, r) => {
    const days = weatherByRegion[r]!.days.filter((d) => d.forecast).slice(0, horizonDays);
    return acc + days.reduce((a, d) => a + d.precipitation, 0) / Math.max(1, regions.length);
  }, 0);

  return {
    kpis: {
      fieldCount: fields.length,
      totalArea: fields.reduce((a, f) => a + f.area, 0),
      demandVolume: [...demandByField.values()].reduce((a, b) => a + b, 0),
      demandReady: fields.length > 0 && demandByField.size === fields.length,
      stressed: waterStates.filter((s) => s.water.status === 'stress').length,
      attention: waterStates.filter((s) => s.water.status === 'attention').length,
      activeTasks: tasks.filter((t) => t.status !== 'done').length,
      overdueTasks: tasks.filter((t) => t.status !== 'done' && t.dueDate < simulationDate).length,
      et0Today: todayEt0,
      rainForecast,
    },
    regions,
    et0Series,
    demandByCrop: [...byCrop.entries()]
      .map(([crop, v]) => ({ crop, name: CROPS[crop].name, color: CROPS[crop].color, volume: v.volume, area: v.area }))
      .sort((a, b) => b.volume - a.volume),
    moisture: waterStates
      .map(({ field, water }) => ({
        id: field.id,
        name: field.name,
        available: Math.round(water.availableShare * 100),
        threshold: Math.round((1 - water.depletionFraction) * 100),
        status: water.status,
      }))
      .sort((a, b) => a.available - a.threshold - (b.available - b.threshold)),
    taskSummary: [
      { key: 'planned', name: 'Запланировано', value: tasks.filter((t) => t.status === 'planned').length },
      { key: 'inProgress', name: 'В работе', value: tasks.filter((t) => t.status === 'inProgress').length },
      { key: 'done', name: 'Выполнено', value: tasks.filter((t) => t.status === 'done').length },
    ],
    regionNames: Object.fromEntries(regions.map((r) => [r, REGIONS[r].name])) as Record<string, string>,
  };
}

export type DashboardModel = ReturnType<typeof buildDashboardModel>;
