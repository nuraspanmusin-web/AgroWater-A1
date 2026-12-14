import { Area, Bar, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { BalanceDay } from '@/domain/hydrology';
import { formatDate, formatNumber } from '@/shared/lib';
import { axisProps, ChartTooltip } from '@/shared/ui';

/** ET0 / ETc / effective rain over the observation window + forecast. */
export function EvapotranspirationChart({ days, today }: { days: readonly BalanceDay[]; today: string }) {
  return (
    <div className="chart-box">
      <ResponsiveContainer>
        <ComposedChart data={days as BalanceDay[]} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="date" {...axisProps} tickFormatter={(v: string) => formatDate(v)} minTickGap={20} />
          <YAxis {...axisProps} unit=" мм" width={56} />
          <Tooltip
            content={
              <ChartTooltip labelFormatter={(l) => formatDate(l, { day: 'numeric', month: 'long' })} valueFormatter={(v) => `${formatNumber(v, 2)} мм/сут`} />
            }
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <ReferenceLine
            x={today}
            stroke="var(--color-text-faint)"
            strokeDasharray="3 3"
            label={{ value: 'сегодня', fill: 'var(--color-text-muted)', fontSize: 11, position: 'insideTopRight' }}
          />
          <Bar dataKey="pe" name="Эфф. осадки Pe" fill="var(--chart-2)" radius={[3, 3, 0, 0]} />
          <Area dataKey="etc" name="ETc = Kc·ET₀" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={0.12} strokeWidth={2} />
          <Line dataKey="et0" name="ET₀ (Харгривс)" stroke="var(--chart-3)" dot={false} strokeWidth={1.6} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
