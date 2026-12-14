import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDate, formatNumber, formatVolume, type VolumeUnit } from '@/shared/lib';
import { axisProps, ChartTooltip } from '@/shared/ui';
import type { DashboardModel } from '../model/dashboardModel';

const REGION_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'];

export function Et0TrendChart({ model }: { model: DashboardModel }) {
  const firstForecast = model.et0Series.find((r) => r.forecast)?.date as string | undefined;
  const last = model.et0Series.at(-1)?.date as string | undefined;
  return (
    <div className="chart-box">
      <ResponsiveContainer>
        <LineChart data={model.et0Series} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          {firstForecast && last && (
            <ReferenceArea
              x1={firstForecast}
              x2={last}
              fill="var(--color-water)"
              fillOpacity={0.06}
              label={{ value: 'прогноз', position: 'insideTop', fill: 'var(--color-text-muted)', fontSize: 11 }}
            />
          )}
          <XAxis dataKey="date" {...axisProps} tickFormatter={(v: string) => formatDate(v)} minTickGap={24} />
          <YAxis {...axisProps} unit=" мм" width={56} />
          <Tooltip
            content={
              <ChartTooltip labelFormatter={(l) => formatDate(l, { day: 'numeric', month: 'long' })} valueFormatter={(v) => `${formatNumber(v, 2)} мм/сут`} />
            }
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {model.regions.map((r, i) => (
            <Line key={r} dataKey={r} name={model.regionNames[r]} stroke={REGION_COLORS[i % REGION_COLORS.length]} dot={false} strokeWidth={1.8} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DemandByCropChart({ model, volumeUnit }: { model: DashboardModel; volumeUnit: VolumeUnit }) {
  const data = model.demandByCrop.map((d) => ({ ...d, value: volumeUnit === 'm3' ? d.volume : d.volume / 1000 }));
  return (
    <div className="chart-box">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -4, bottom: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="name" {...axisProps} interval={0} tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }} />
          <YAxis {...axisProps} width={56} />
          <Tooltip
            cursor={{ fill: 'var(--color-surface-sunken)' }}
            content={<ChartTooltip valueFormatter={(v) => formatVolume(volumeUnit === 'm3' ? v : v * 1000, volumeUnit)} />}
          />
          <Bar dataKey="value" name="Потребность брутто" radius={[4, 4, 0, 0]}>
            {data.map((d) => (
              <Cell key={d.crop} fill={d.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SoilMoistureChart({ model }: { model: DashboardModel }) {
  const color = { stress: 'var(--color-danger)', attention: 'var(--color-warning)', optimal: 'var(--color-success)' } as const;
  return (
    <div className="chart-box" style={{ height: Math.max(220, model.moisture.length * 34 + 40) }}>
      <ResponsiveContainer>
        <BarChart data={model.moisture} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" horizontal={false} />
          <XAxis type="number" domain={[0, 100]} {...axisProps} unit="%" />
          <YAxis type="category" dataKey="name" {...axisProps} width={170} />
          <Tooltip cursor={{ fill: 'var(--color-surface-sunken)' }} content={<ChartTooltip valueFormatter={(v) => `${v} %`} />} />
          <Bar dataKey="available" name="Доступная влага, % TAW" radius={[0, 4, 4, 0]} barSize={16}>
            {model.moisture.map((m) => (
              <Cell key={m.id} fill={color[m.status]} />
            ))}
          </Bar>
          <Bar
            dataKey="threshold"
            name="Порог стресса (1 − p)"
            fill="transparent"
            stroke="var(--color-text-faint)"
            strokeDasharray="3 3"
            barSize={16}
            radius={[0, 4, 4, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TaskDonut({ model }: { model: DashboardModel }) {
  const colors = ['var(--chart-2)', 'var(--chart-3)', 'var(--chart-1)'];
  const total = model.taskSummary.reduce((a, t) => a + t.value, 0);
  return (
    <div className="donut">
      <div className="chart-box chart-box--sm" style={{ position: 'relative' }}>
        <ResponsiveContainer>
          <PieChart>
            <Pie data={model.taskSummary} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="88%" paddingAngle={2} stroke="none">
              {model.taskSummary.map((t, i) => (
                <Cell key={t.key} fill={colors[i]} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip valueFormatter={(v) => `${v} задач`} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut__center">
          <b>{total}</b>
          <span>задач</span>
        </div>
      </div>
      <div className="legend-inline" style={{ justifyContent: 'center' }}>
        {model.taskSummary.map((t, i) => (
          <span key={t.key} style={{ ['--c' as string]: colors[i] }}>
            {t.name}: {t.value}
          </span>
        ))}
      </div>
    </div>
  );
}
