import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { BalanceDay } from '@/domain/hydrology';
import { formatDate, formatNumber } from '@/shared/lib';
import { axisProps, ChartTooltip } from '@/shared/ui';

interface Props {
  rainfed: readonly BalanceDay[];
  irrigated: readonly BalanceDay[];
}

/**
 * Root-zone depletion forecast: rain-fed vs. auto-irrigated scenario.
 * Depletion axis is inverted in meaning: higher = drier. Above RAW → crop is stressed.
 */
export function WaterBalanceChart({ rainfed, irrigated }: Props) {
  const data = rainfed.map((d, i) => ({
    date: d.date,
    rainfed: d.depletion,
    irrigated: irrigated[i]?.depletion ?? 0,
    irrigation: irrigated[i]?.irrigationNet ?? 0,
    raw: d.raw,
    taw: d.taw,
  }));
  return (
    <div className="chart-box chart-box--lg">
      <ResponsiveContainer>
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="date" {...axisProps} tickFormatter={(v: string) => formatDate(v)} minTickGap={16} />
          <YAxis {...axisProps} unit=" мм" width={64} />
          <Tooltip
            content={
              <ChartTooltip labelFormatter={(l) => formatDate(l, { day: 'numeric', month: 'long' })} valueFormatter={(v) => `${formatNumber(v, 1)} мм`} />
            }
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="irrigation" name="Полив (нетто)" fill="var(--chart-2)" opacity={0.35} radius={[3, 3, 0, 0]} />
          <Line dataKey="taw" name="TAW — точка завядания" stroke="var(--color-danger)" strokeDasharray="6 4" dot={false} strokeWidth={1.5} />
          <Line dataKey="raw" name="RAW — порог стресса" stroke="var(--chart-3)" strokeDasharray="4 4" dot={false} strokeWidth={1.5} />
          <Line dataKey="rainfed" name="Dr без полива" stroke="var(--color-soil)" strokeWidth={2.2} dot={false} />
          <Line dataKey="irrigated" name="Dr с поливом по RAW" stroke="var(--chart-1)" strokeWidth={2.2} dot={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
