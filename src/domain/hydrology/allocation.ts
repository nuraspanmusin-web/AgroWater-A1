/**
 * Water allocation among fields under a limited supply quota Q.
 *
 * Yield response (Stewart / FAO-33):  1 − Ya/Ym = Ky · (1 − ETa/ETm)
 * With irrigation x_i ≤ d_i the seasonal ET deficit is (1 − x_i/d_i) · NIR_i/ETm,season, therefore
 *   Ya_i(x_i) = Ym_i · (1 − Ky_i · D_i · (1 − x_i/d_i)),  D_i = NIR_i / ETm,season,i
 * which is LINEAR in x_i. The optimisation problem
 *   max Σ w_i · Ya_i(x_i)   s.t.  Σ x_i ≤ Q,  0 ≤ x_i ≤ d_i
 * is a continuous (fractional) knapsack: the greedy rule "fill fields in descending order
 * of marginal value per m³" is provably optimal (Dantzig, 1957).
 */

export type AllocationStrategy = 'proportional' | 'priority' | 'equalPerHectare' | 'optimal';
export type AllocationObjective = 'revenue' | 'yield';

export const STRATEGY_LABELS: Record<AllocationStrategy, string> = {
  proportional: 'Пропорционально потребности',
  priority: 'По приоритету водопользователя',
  equalPerHectare: 'Равная норма на гектар',
  optimal: 'Оптимизация (модель Стюарта)',
};

export const OBJECTIVE_LABELS: Record<AllocationObjective, string> = {
  revenue: 'Максимум выручки',
  yield: 'Максимум относительной урожайности',
};

export interface AllocationItem {
  fieldId: string;
  name: string;
  area: number;
  priority: number;
  /** Gross water demand d_i, m³ */
  demand: number;
  /** D = NIR (horizon) / ETm (season) */
  irrigationDependency: number;
  ky: number;
  /** Ym · A, t */
  potentialYieldT: number;
  pricePerTonne: number;
}

export interface FieldAllocation {
  fieldId: string;
  name: string;
  demand: number;
  allocated: number;
  /** x / d, 0..1 */
  coverage: number;
  /** Ya / Ym */
  relativeYield: number;
  yieldT: number;
  yieldLossT: number;
  revenue: number;
  revenueLoss: number;
  /** Marginal value of water, KZT/m³ (revenue objective) */
  marginalValue: number;
}

export interface AllocationResult {
  strategy: AllocationStrategy;
  objective: AllocationObjective;
  quota: number;
  totalDemand: number;
  totalAllocated: number;
  fields: FieldAllocation[];
  totalRevenue: number;
  totalRevenueLoss: number;
  totalYieldT: number;
  /** Area-weighted mean Ya/Ym */
  meanRelativeYield: number;
  /** Economic water productivity, KZT per m³ allocated */
  waterProductivity: number;
  /** Jain's fairness index of coverage, 1/n..1 (1 = perfectly equal) */
  fairness: number;
}

export function relativeYield(item: AllocationItem, allocated: number): number {
  if (item.demand <= 0) return 1;
  const deficit = 1 - Math.min(1, allocated / item.demand);
  return clamp01(1 - item.ky * item.irrigationDependency * deficit);
}

/** Marginal gain of objective per m³ (constant because the model is linear). */
export function marginalValue(item: AllocationItem, objective: AllocationObjective): number {
  if (item.demand <= 0) return 0;
  const perUnitRelYield = (item.ky * item.irrigationDependency) / item.demand;
  return objective === 'revenue' ? perUnitRelYield * item.potentialYieldT * item.pricePerTonne : perUnitRelYield * item.area;
}

type Allocator = (items: readonly AllocationItem[], quota: number, objective: AllocationObjective) => number[];

const proportional: Allocator = (items, quota) => {
  const total = sum(items.map((i) => i.demand));
  const share = total > 0 ? Math.min(1, quota / total) : 0;
  return items.map((i) => i.demand * share);
};

const priority: Allocator = (items, quota) => {
  const order = items.map((item, index) => ({ item, index })).sort((a, b) => a.item.priority - b.item.priority || a.item.demand - b.item.demand);
  return fillInOrder(items.length, order, quota);
};

/** Water-filling: equal depth per hectare q, capped by each field's demand. */
const equalPerHectare: Allocator = (items, quota) => {
  const result = items.map(() => 0);
  let remaining = quota;
  const open = items.map((item, index) => ({ item, index })).filter(({ item }) => item.demand > 0 && item.area > 0);
  open.sort((a, b) => a.item.demand / a.item.area - b.item.demand / b.item.area);
  let openArea = sum(open.map(({ item }) => item.area));
  for (const { item, index } of open) {
    const q = remaining / openArea; // m³ per ha available for every still-open field
    const need = item.demand / item.area;
    const perHa = Math.min(q, need);
    result[index] = perHa * item.area;
    remaining -= result[index]!;
    openArea -= item.area;
  }
  return result;
};

const optimal: Allocator = (items, quota, objective) => {
  const order = items.map((item, index) => ({ item, index, value: marginalValue(item, objective) })).sort((a, b) => b.value - a.value);
  return fillInOrder(items.length, order, quota);
};

const ALLOCATORS: Record<AllocationStrategy, Allocator> = { proportional, priority, equalPerHectare, optimal };

export function allocate(
  items: readonly AllocationItem[],
  quota: number,
  strategy: AllocationStrategy,
  objective: AllocationObjective = 'revenue',
): AllocationResult {
  const safeQuota = Math.max(0, quota);
  const amounts = ALLOCATORS[strategy](items, safeQuota, objective);

  const fields: FieldAllocation[] = items.map((item, idx) => {
    const allocated = amounts[idx] ?? 0;
    const ry = relativeYield(item, allocated);
    const yieldT = item.potentialYieldT * ry;
    return {
      fieldId: item.fieldId,
      name: item.name,
      demand: item.demand,
      allocated,
      coverage: item.demand > 0 ? allocated / item.demand : 1,
      relativeYield: ry,
      yieldT,
      yieldLossT: item.potentialYieldT - yieldT,
      revenue: yieldT * item.pricePerTonne,
      revenueLoss: (item.potentialYieldT - yieldT) * item.pricePerTonne,
      marginalValue: marginalValue(item, 'revenue'),
    };
  });

  const totalAllocated = sum(fields.map((f) => f.allocated));
  const totalRevenue = sum(fields.map((f) => f.revenue));
  const totalArea = sum(items.map((i) => i.area));
  const coverages = fields.filter((f) => f.demand > 0).map((f) => f.coverage);

  return {
    strategy,
    objective,
    quota: safeQuota,
    totalDemand: sum(items.map((i) => i.demand)),
    totalAllocated,
    fields,
    totalRevenue,
    totalRevenueLoss: sum(fields.map((f) => f.revenueLoss)),
    totalYieldT: sum(fields.map((f) => f.yieldT)),
    meanRelativeYield: totalArea > 0 ? sum(items.map((i, k) => i.area * fields[k]!.relativeYield)) / totalArea : 1,
    waterProductivity: totalAllocated > 0 ? totalRevenue / totalAllocated : 0,
    fairness: jainIndex(coverages),
  };
}

export const ALL_STRATEGIES: AllocationStrategy[] = ['proportional', 'priority', 'equalPerHectare', 'optimal'];

export function compareStrategies(items: readonly AllocationItem[], quota: number, objective: AllocationObjective) {
  return ALL_STRATEGIES.map((s) => allocate(items, quota, s, objective));
}

export interface SweepPoint {
  quotaShare: number;
  quota: number;
  values: Record<AllocationStrategy, number>;
}

/** Water–revenue production curve: total revenue of each strategy as quota grows 0 → Σd. */
export function quotaSweep(items: readonly AllocationItem[], objective: AllocationObjective, steps = 10): SweepPoint[] {
  const total = sum(items.map((i) => i.demand));
  return Array.from({ length: steps + 1 }, (_, k) => {
    const quotaShare = k / steps;
    const quota = total * quotaShare;
    const values = Object.fromEntries(
      ALL_STRATEGIES.map((s) => {
        const r = allocate(items, quota, s, objective);
        return [s, objective === 'revenue' ? r.totalRevenue : r.meanRelativeYield];
      }),
    ) as Record<AllocationStrategy, number>;
    return { quotaShare, quota, values };
  });
}

export function jainIndex(values: readonly number[]): number {
  if (values.length === 0) return 1;
  const s = sum(values);
  const s2 = sum(values.map((v) => v * v));
  return s2 === 0 ? 1 : (s * s) / (values.length * s2);
}

function fillInOrder(length: number, order: ReadonlyArray<{ item: AllocationItem; index: number }>, quota: number): number[] {
  const result = Array.from({ length }, () => 0);
  let remaining = quota;
  for (const { item, index } of order) {
    if (remaining <= 0) break;
    const give = Math.min(item.demand, remaining);
    result[index] = give;
    remaining -= give;
  }
  return result;
}

function sum(values: readonly number[]): number {
  return values.reduce((a, b) => a + b, 0);
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}
