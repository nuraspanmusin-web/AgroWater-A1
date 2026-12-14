import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ALL_STRATEGIES, STRATEGY_LABELS, type AllocationObjective, type SweepPoint } from '@/domain/hydrology';
import { formatNumber } from '@/shared/lib';
import { axisProps, ChartTooltip } from '@/shared/ui';
import { strategyColor } from './StrategyComparison';

/** "Water production function": objective value vs. available quota for each strategy. */
export function ProductionCurveChart({
  sweep,
  objective,
  currentShare,
}: {
  sweep: readonly SweepPoint[];
  objective: AllocationObjective;
  currentShare: number;
}) {
  const data = sweep.map((p) => ({
    share: Math.round(p.quotaShare * 100),
    ...Object.fromEntries(ALL_STRATEGIES.map((s) => [s, objective === 'revenue' ? p.values[s] / 1e6 : p.values[s] * 100])),
  }));
  const unit = objective === 'revenue' ? 'млн ₸' : '% Ym';
  return (
    <div className="chart-box">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, left: -4, bottom: 4 }}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="share" {...axisProps} unit="%" />
          <YAxis {...axisProps} width={64} domain={['auto', 'auto']} />
          <Tooltip content={<ChartTooltip labelFormatter={(l) => `Квота: ${l} % от потребности`} valueFormatter={(v) => `${formatNumber(v, 1)} ${unit}`} />} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <ReferenceLine x={Math.round(Math.min(1, currentShare) * 20) * 5} stroke="var(--color-text-faint)" strokeDasharray="3 3" />
          {ALL_STRATEGIES.map((s) => (
            <Line key={s} dataKey={s} name={STRATEGY_LABELS[s]} stroke={strategyColor(s)} strokeWidth={s === 'optimal' ? 2.6 : 1.6} dot={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
