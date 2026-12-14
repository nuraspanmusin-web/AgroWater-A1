import { describe, expect, it } from 'vitest';
import { generateSeries } from '@/mocks/climate';
import { seedFields, seedTasks } from '@/mocks/seed';
import { buildDashboardModel } from './model/dashboardModel';

describe('buildDashboardModel', () => {
  const weatherByRegion = Object.fromEntries(
    (['turkestan', 'kyzylorda', 'almaty', 'zhambyl'] as const).map((r) => [
      r,
      { region: r, latitude: 43, date: '2026-07-15', days: generateSeries(r, '2026-07-15', 30, 14) },
    ]),
  );
  const model = buildDashboardModel({ fields: seedFields, weatherByRegion, tasks: seedTasks, simulationDate: '2026-07-15', horizonDays: 7 });

  it('aggregates KPIs', () => {
    expect(model.kpis.fieldCount).toBe(8);
    expect(model.kpis.totalArea).toBe(730);
    expect(model.kpis.demandReady).toBe(true);
    expect(model.kpis.demandVolume).toBeGreaterThan(0);
    expect(model.kpis.activeTasks).toBe(4);
  });

  it('builds an ET0 series of 44 days for every region', () => {
    expect(model.et0Series).toHaveLength(44);
    expect(model.regions).toHaveLength(4);
  });

  it('demand by crop sums to total demand', () => {
    const sum = model.demandByCrop.reduce((a, d) => a + d.volume, 0);
    expect(sum).toBeCloseTo(model.kpis.demandVolume);
  });

  it('weather generator is deterministic', () => {
    expect(generateSeries('almaty', '2026-07-15', 3, 3)).toEqual(generateSeries('almaty', '2026-07-15', 3, 3));
  });
});
