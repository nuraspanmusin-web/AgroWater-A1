import { formatNumber } from '../lib';

interface TooltipEntry {
  name?: string | number;
  value?: number | string | ReadonlyArray<number | string>;
  color?: string;
  dataKey?: string | number | ((obj: unknown) => unknown);
  unit?: string | number;
}

export interface ChartTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<TooltipEntry>;
  label?: string | number;
  labelFormatter?: (label: string) => string;
  valueFormatter?: (value: number, name: string) => string;
}

/** Theme-aware tooltip for Recharts. */
export function ChartTooltip({ active, payload, label, labelFormatter, valueFormatter }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip__title">{labelFormatter ? labelFormatter(String(label)) : label}</div>
      {payload.map((p, i) => (
        <div key={i} className="chart-tooltip__row">
          <span>
            <i className="chart-tooltip__swatch" style={{ background: p.color }} />
            {p.name}
          </span>
          <b>{typeof p.value === 'number' ? (valueFormatter ? valueFormatter(p.value, String(p.name)) : formatNumber(p.value, 1)) : String(p.value ?? '')}</b>
        </div>
      ))}
    </div>
  );
}

export const axisProps = {
  stroke: 'var(--color-text-faint)',
  tick: { fill: 'var(--color-text-muted)', fontSize: 11 },
  tickLine: false,
  axisLine: { stroke: 'var(--color-border)' },
} as const;
