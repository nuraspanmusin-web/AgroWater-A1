import { Trophy } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { STRATEGY_LABELS, type AllocationResult, type AllocationStrategy } from '@/domain/hydrology';
import { cn, formatMoney, formatNumber, formatPercent, formatVolume, type VolumeUnit } from '@/shared/lib';
import { axisProps, Badge, ChartTooltip } from '@/shared/ui';

const COLORS: Record<AllocationStrategy, string> = {
  proportional: 'var(--chart-2)',
  priority: 'var(--chart-3)',
  equalPerHectare: 'var(--chart-4)',
  optimal: 'var(--chart-1)',
};
export const strategyColor = (s: AllocationStrategy) => COLORS[s];

interface Props {
  results: readonly AllocationResult[];
  selected: AllocationStrategy;
  volumeUnit: VolumeUnit;
  onSelect: (s: AllocationStrategy) => void;
}

/** Multi-criteria comparison: economic efficiency vs. equity (Jain index). */
export function StrategyComparison({ results, selected, volumeUnit, onSelect }: Props) {
  const best = results.reduce<AllocationResult | undefined>((b, r) => (!b || r.totalRevenue > b.totalRevenue ? r : b), undefined);
  const fairest = results.reduce<AllocationResult | undefined>((b, r) => (!b || r.fairness > b.fairness ? r : b), undefined);

  return (
    <div className="stack">
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Стратегия</th>
              <th className="num">Выделено</th>
              <th className="num">Выручка</th>
              <th className="num">Потери</th>
              <th className="num">Ya/Ym ср.</th>
              <th className="num">₸ / м³</th>
              <th className="num" title="Индекс справедливости Джейна по обеспеченности">
                Джейн
              </th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.strategy} className={cn('selectable', r.strategy === selected && 'is-selected')} onClick={() => onSelect(r.strategy)}>
                <td>
                  <span className="row">
                    <i className="crop-dot" style={{ background: COLORS[r.strategy] }} />
                    <button className="link-btn" onClick={() => onSelect(r.strategy)} aria-pressed={r.strategy === selected}>
                      {STRATEGY_LABELS[r.strategy]}
                    </button>
                    {r === best && (
                      <Badge tone="success">
                        <Trophy size={11} /> max выручка
                      </Badge>
                    )}
                    {r === fairest && r !== best && <Badge tone="info">max равенство</Badge>}
                  </span>
                </td>
                <td className="num">{formatVolume(r.totalAllocated, volumeUnit)}</td>
                <td className="num cell-strong">{formatMoney(r.totalRevenue)}</td>
                <td className="num" style={{ color: 'var(--color-danger)' }}>
                  −{formatMoney(r.totalRevenueLoss)}
                </td>
                <td className="num">{formatPercent(r.meanRelativeYield, 1)}</td>
                <td className="num">{formatNumber(r.waterProductivity)}</td>
                <td className="num">{formatNumber(r.fairness, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function StrategyLossChart({ results }: { results: readonly AllocationResult[] }) {
  const chartData = results.map((r) => ({ name: STRATEGY_LABELS[r.strategy], strategy: r.strategy, loss: r.totalRevenueLoss / 1e6 }));
  return (
    <div className="chart-box chart-box--sm">
      <ResponsiveContainer>
        <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 16 }}>
          <CartesianGrid stroke="var(--chart-grid)" horizontal={false} />
          <XAxis type="number" {...axisProps} unit=" млн" />
          <YAxis type="category" dataKey="name" {...axisProps} width={190} />
          <Tooltip cursor={{ fill: 'var(--color-surface-sunken)' }} content={<ChartTooltip valueFormatter={(v) => `${formatNumber(v, 1)} млн ₸`} />} />
          <Bar dataKey="loss" name="Потери выручки от дефицита" radius={[0, 4, 4, 0]}>
            {chartData.map((d) => (
              <Cell key={d.strategy} fill={COLORS[d.strategy]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
