import { AlertTriangle, CloudRain, Droplets, LandPlot, ListChecks, Sun } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { buildDashboardModel, DemandByCropChart, Et0TrendChart, SoilMoistureChart, TaskDonut } from '@/features/analytics';
import { useAuth } from '@/features/auth';
import { useFields } from '@/features/fields';
import { useSettings } from '@/features/settings';
import { useTasks } from '@/features/tasks';
import { useWeather, WeatherStrip } from '@/features/weather';
import { REGIONS, type RegionId } from '@/domain/hydrology';
import { useDocumentTitle } from '@/shared/hooks';
import { formatNumber, formatVolume } from '@/shared/lib';
import { Card, ErrorState, PageHeader, SkeletonRows, StatCard, Tabs } from '@/shared/ui';

/**
 * Page = composition layer. It pulls data from independent features through their public
 * hooks and hands it to the analytics feature — the features never talk to each other directly.
 */
export default function DashboardPage() {
  useDocumentTitle('Дашборд');
  const { user } = useAuth();
  const settings = useSettings();
  const fields = useFields();
  const tasks = useTasks();
  const regions = useMemo(() => [...new Set(fields.fields.map((f) => f.region))], [fields.fields]);
  const weather = useWeather(regions, settings.simulationDate);
  const [region, setRegion] = useState<RegionId | null>(null);

  const model = useMemo(
    () =>
      buildDashboardModel({
        fields: fields.fields,
        weatherByRegion: weather.byRegion,
        tasks: tasks.tasks,
        simulationDate: settings.simulationDate,
        horizonDays: settings.horizonDays,
      }),
    [fields.fields, weather.byRegion, tasks.tasks, settings.simulationDate, settings.horizonDays],
  );

  const loading = fields.status === 'loading' && fields.fields.length === 0;
  const weatherReady = weather.status === 'succeeded' && regions.length > 0;
  const activeRegion = region ?? regions[0];
  const k = model.kpis;

  return (
    <>
      <PageHeader
        title={`Здравствуйте, ${user?.name.split(' ')[0] ?? ''}`}
        description={`Оперативная сводка по водопотреблению агросистемы на горизонте ${settings.horizonDays} дн.`}
      />
      {fields.status === 'failed' ? (
        <ErrorState message={fields.error ?? ''} onRetry={fields.reload} />
      ) : (
        <div className="stack">
          <div className="grid grid--kpi">
            <StatCard
              label="Поля под управлением"
              icon={<LandPlot size={16} />}
              loading={loading}
              value={formatNumber(k.fieldCount)}
              hint={`${formatNumber(k.totalArea)} га орошаемых земель`}
            />
            <StatCard
              label={`Потребность в воде, ${settings.horizonDays} дн.`}
              icon={<Droplets size={16} />}
              tone="info"
              loading={loading || !k.demandReady}
              value={formatVolume(k.demandVolume, settings.volumeUnit)}
              hint="брутто, с учётом КПД техники полива"
            />
            <StatCard
              label="Поля в водном стрессе"
              icon={<AlertTriangle size={16} />}
              tone={k.stressed ? 'danger' : 'success'}
              loading={loading}
              value={<Link to="/fields">{k.stressed}</Link>}
              hint={`${k.attention} — на грани порога RAW`}
            />
            <StatCard
              label="ET₀ сегодня (средн.)"
              icon={<Sun size={16} />}
              tone="warning"
              loading={!weatherReady}
              value={`${formatNumber(k.et0Today, 1)} мм`}
              hint={
                <>
                  <CloudRain size={12} /> осадки за горизонт ≈ {formatNumber(k.rainForecast, 1)} мм
                </>
              }
            />
            <StatCard
              label="Активные задачи"
              icon={<ListChecks size={16} />}
              loading={tasks.status === 'loading' && !tasks.tasks.length}
              value={<Link to="/tasks">{k.activeTasks}</Link>}
              hint={k.overdueTasks ? `${k.overdueTasks} просрочено` : 'просроченных нет'}
              tone={k.overdueTasks ? 'warning' : 'default'}
            />
          </div>

          <div className="grid grid--main-aside">
            <Card title="Эталонная эвапотранспирация ET₀ по регионам" subtitle="Харгривс–Самани · 30 дней наблюдений и 14 дней прогноза">
              {weather.status === 'failed' ? (
                <ErrorState message={weather.error ?? ''} onRetry={weather.retry} />
              ) : weatherReady ? (
                <Et0TrendChart model={model} />
              ) : (
                <SkeletonRows rows={8} />
              )}
            </Card>
            <Card title="Задачи" subtitle="Статус работ по полям">
              {tasks.status === 'succeeded' ? <TaskDonut model={model} /> : <SkeletonRows rows={6} />}
            </Card>
          </div>

          <div className="grid grid--2">
            <Card title="Запас продуктивной влаги" subtitle="Доля TAW, доступная растениям; пунктир — порог стресса (1 − p)">
              {loading ? <SkeletonRows rows={8} /> : <SoilMoistureChart model={model} />}
            </Card>
            <Card
              title="Потребность в поливе по культурам"
              subtitle={`Брутто, ${settings.volumeUnit === 'm3' ? 'м³' : 'тыс. м³'} на ${settings.horizonDays} дн.`}
            >
              {k.demandReady ? <DemandByCropChart model={model} volumeUnit={settings.volumeUnit} /> : <SkeletonRows rows={8} />}
            </Card>
          </div>

          {activeRegion && (
            <Card
              title="Прогноз погоды"
              subtitle="Kazhydromet-подобный прогноз (mock) · ET₀ рассчитывается на клиенте"
              actions={
                <Tabs label="Регион" value={activeRegion} onChange={(r) => setRegion(r)} items={regions.map((r) => ({ value: r, label: REGIONS[r].name }))} />
              }
            >
              {weather.byRegion[activeRegion] ? (
                <WeatherStrip days={weather.byRegion[activeRegion]!.days} latitude={weather.byRegion[activeRegion]!.latitude} />
              ) : (
                <SkeletonRows rows={2} />
              )}
            </Card>
          )}
        </div>
      )}
    </>
  );
}
