import { CalendarClock, Droplets, Gauge, Info, Sprout } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { useSelector } from 'react-redux';
import { computeFieldDemand, CROPS, cropPhase, IRRIGATION, REGIONS, simulateWaterBalance, SOILS, soilWaterState, STAGE_LABELS } from '@/domain/hydrology';
import type { WeatherResponse } from '@/shared/api';
import { formatDate, formatNumber, formatPercent, formatVolume, useThunkDispatch, type RequestStatus, type VolumeUnit } from '@/shared/lib';
import { Button, Card, EmptyState, ErrorState, PageLoader, SkeletonRows, StatCard } from '@/shared/ui';
import { useField, useFields } from '../hooks/useFields';
import { selectFieldsMutation, updateField } from '../model/fieldsSlice';
import { EvapotranspirationChart } from '../ui/EvapotranspirationChart';
import { CropLabel, MoistureBadge } from '../ui/labels';
import { WaterBalanceChart } from '../ui/WaterBalanceChart';

interface Props {
  fieldId: string;
  simulationDate: string;
  horizonDays: number;
  volumeUnit: VolumeUnit;
  weather?: WeatherResponse;
  weatherStatus: RequestStatus;
  weatherError?: string;
  onRetryWeather: () => void;
  canEdit: boolean;
  /** Slot for actions provided by the page (e.g. planning a task — another feature) */
  actions?: ReactNode;
}

export function FieldDetailsContainer({
  fieldId,
  simulationDate,
  horizonDays,
  volumeUnit,
  weather,
  weatherStatus,
  weatherError,
  onRetryWeather,
  canEdit,
  actions,
}: Props) {
  const { status, error, reload } = useFields();
  const field = useField(fieldId);

  if (!field) {
    if (status === 'loading' || status === 'idle') return <PageLoader />;
    if (status === 'failed') return <ErrorState message={error ?? ''} onRetry={reload} />;
    return <EmptyState title="Поле не найдено" description="Возможно, оно было удалено." />;
  }

  const water = soilWaterState(field);
  const phase = cropPhase(field.crop, field.plantingDate, simulationDate);
  const crop = CROPS[field.crop];

  return (
    <div className="stack">
      <div className="grid grid--kpi">
        <StatCard
          label="Фаза развития"
          icon={<Sprout size={16} />}
          value={STAGE_LABELS[phase.stage]}
          hint={`${phase.dap >= 0 ? phase.dap : 0}-й день · Kc = ${formatNumber(phase.kc, 2)}`}
        />
        <StatCard
          label="Доступная влага"
          icon={<Droplets size={16} />}
          tone={water.status === 'stress' ? 'danger' : water.status === 'attention' ? 'warning' : 'success'}
          value={formatPercent(water.availableShare)}
          hint={
            <>
              Dr = {formatNumber(water.depletion)} мм из TAW {formatNumber(water.taw)} мм
            </>
          }
        />
        <StatCard
          label="Коэффициент стресса Ks"
          icon={<Gauge size={16} />}
          value={formatNumber(water.ks, 2)}
          hint={water.ks < 1 ? 'ETa < ETc — потери урожая' : 'Стресса нет'}
          tone={water.ks < 1 ? 'danger' : 'default'}
        />
        <ForecastDemandStat field={field} weather={weather} horizonDays={horizonDays} volumeUnit={volumeUnit} />
      </div>

      <div className="grid grid--main-aside">
        <Card
          title="Прогноз водного баланса корнеобитаемого слоя"
          subtitle="FAO-56: Dr,i = Dr,i−1 − Pe − I + ETa · сравнение сценариев «без полива» и «полив при Dr > RAW»"
        >
          <WeatherBlock status={weatherStatus} error={weatherError} onRetry={onRetryWeather} hasData={!!weather}>
            {weather && <BalanceCharts field={field} weather={weather} mode="balance" today={simulationDate} />}
          </WeatherBlock>
        </Card>

        <Card title="Паспорт поля" actions={<MoistureBadge status={water.status} />}>
          <dl className="kv">
            <dt>Культура</dt>
            <dd>
              <CropLabel crop={field.crop} />
            </dd>
            <dt>Регион</dt>
            <dd>{REGIONS[field.region].name}</dd>
            <dt>Площадь</dt>
            <dd>{formatNumber(field.area)} га</dd>
            <dt>Почва</dt>
            <dd>{SOILS[field.soil].name}</dd>
            <dt>Полив</dt>
            <dd>
              {IRRIGATION[field.irrigation].name}, КПД {formatPercent(IRRIGATION[field.irrigation].efficiency)}
            </dd>
            <dt>Посев</dt>
            <dd>{formatDate(field.plantingDate, { day: 'numeric', month: 'long', year: 'numeric' })}</dd>
            <dt>Корнеобитаемый слой Zr</dt>
            <dd>{formatNumber(water.zr, 1)} м</dd>
            <dt>TAW / RAW</dt>
            <dd>
              {formatNumber(water.taw)} / {formatNumber(water.raw)} мм
            </dd>
            <dt>Ky (FAO-33)</dt>
            <dd>{formatNumber(crop.ky, 2)}</dd>
            <dt>Потенциальная урожайность</dt>
            <dd>{formatNumber(crop.potentialYield, 1)} т/га</dd>
          </dl>
          <div className="divider" />
          {canEdit && <MoistureUpdate key={field.updatedAt} fieldId={field.id} current={field.soilMoisture} soil={field.soil} />}
          {actions && (
            <div className="row row--wrap" style={{ marginTop: 12 }}>
              {actions}
            </div>
          )}
        </Card>
      </div>

      <Card title="Эвапотранспирация и осадки" subtitle="30 дней наблюдений + 14 дней прогноза · ET₀ по Харгривсу–Самани (FAO-56, ур. 52)">
        <WeatherBlock status={weatherStatus} error={weatherError} onRetry={onRetryWeather} hasData={!!weather}>
          {weather && <BalanceCharts field={field} weather={weather} mode="et" today={simulationDate} />}
        </WeatherBlock>
      </Card>
    </div>
  );
}

function WeatherBlock({
  status,
  error,
  onRetry,
  hasData,
  children,
}: {
  status: RequestStatus;
  error?: string;
  onRetry: () => void;
  hasData: boolean;
  children: ReactNode;
}) {
  if (status === 'failed' && !hasData) return <ErrorState message={error ?? 'Не удалось получить метеоданные'} onRetry={onRetry} />;
  if (!hasData) return <SkeletonRows rows={8} />;
  return <>{children}</>;
}

function BalanceCharts({
  field,
  weather,
  mode,
  today,
}: {
  field: Parameters<typeof simulateWaterBalance>[0];
  weather: WeatherResponse;
  mode: 'balance' | 'et';
  today: string;
}) {
  const series = useMemo(() => {
    const forecast = weather.days.filter((d) => d.forecast);
    return {
      all: simulateWaterBalance(field, weather.days, { policy: 'none', latitude: weather.latitude }),
      rainfed: simulateWaterBalance(field, forecast, { policy: 'none', latitude: weather.latitude }),
      irrigated: simulateWaterBalance(field, forecast, { policy: 'auto', latitude: weather.latitude }),
    };
  }, [field, weather]);

  if (mode === 'et') return <EvapotranspirationChart days={series.all} today={today} />;

  const nextIrrigation = series.irrigated.find((d) => d.irrigationNet > 0);
  const totalGross = series.irrigated.reduce((a, d) => a + d.irrigationGross, 0);
  return (
    <div className="stack">
      <WaterBalanceChart rainfed={series.rainfed} irrigated={series.irrigated} />
      <div className="callout">
        {nextIrrigation ? <CalendarClock size={18} /> : <Info size={18} />}
        <span>
          {nextIrrigation ? (
            <>
              Рекомендация: ближайший полив <b>{formatDate(nextIrrigation.date, { day: 'numeric', month: 'long' })}</b> нормой{' '}
              <b>{formatNumber(nextIrrigation.irrigationNet)} мм</b> нетто. За 14 дней требуется <b>{formatVolume(totalGross * 10 * field.area)}</b> брутто (
              {formatNumber(totalGross)} мм с учётом КПД).
            </>
          ) : (
            <>Запасов почвенной влаги и осадков достаточно — полив в ближайшие 14 дней не требуется.</>
          )}
        </span>
      </div>
    </div>
  );
}

function ForecastDemandStat({
  field,
  weather,
  horizonDays,
  volumeUnit,
}: {
  field: Parameters<typeof computeFieldDemand>[0];
  weather?: WeatherResponse;
  horizonDays: number;
  volumeUnit: VolumeUnit;
}) {
  const demand = useMemo(
    () => (weather ? computeFieldDemand(field, weather.days.filter((d) => d.forecast).slice(0, horizonDays), weather.latitude) : null),
    [field, weather, horizonDays],
  );
  return (
    <StatCard
      label={`Потребность на ${horizonDays} дн.`}
      icon={<Droplets size={16} />}
      tone="info"
      loading={!demand}
      value={demand ? formatVolume(demand.volume, volumeUnit) : ''}
      hint={demand ? `ETm ${formatNumber(demand.etm)} мм · NIR ${formatNumber(demand.netMm)} мм` : undefined}
    />
  );
}

function MoistureUpdate({ fieldId, current, soil }: { fieldId: string; current: number; soil: keyof typeof SOILS }) {
  const dispatch = useThunkDispatch();
  const mutation = useSelector(selectFieldsMutation);
  const [value, setValue] = useState(current);
  const s = SOILS[soil];
  return (
    <div className="stack stack--sm">
      <label className="form-field" style={{ gap: 4 }}>
        <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 550 }}>Новый замер влажности θ: {formatNumber(value, 3)} м³/м³</span>
        <input type="range" min={s.wiltingPoint} max={s.fieldCapacity} step={0.005} value={value} onChange={(e) => setValue(Number(e.target.value))} />
      </label>
      <Button
        size="sm"
        variant="secondary"
        disabled={Math.abs(value - current) < 1e-6}
        loading={mutation.status === 'loading'}
        onClick={() => dispatch(updateField({ id: fieldId, patch: { soilMoisture: Number(value.toFixed(3)) } }))}
      >
        Сохранить замер
      </Button>
    </div>
  );
}
