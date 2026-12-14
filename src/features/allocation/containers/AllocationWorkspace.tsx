import { Calculator, Save, Scale, TrendingUp, Waves } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { ALL_STRATEGIES, OBJECTIVE_LABELS, STRATEGY_LABELS, type AllocationObjective, type Field, type RegionId } from '@/domain/hydrology';
import type { WeatherResponse } from '@/shared/api';
import { useDebounce } from '@/shared/hooks';
import { formatMoney, formatNumber, formatPercent, formatVolume, useThunkDispatch, type RequestStatus, type VolumeUnit } from '@/shared/lib';
import { Button, Card, EmptyState, ErrorState, SelectInput, SkeletonRows, StatCard, Tabs } from '@/shared/ui';
import { buildAllocationItems } from '../lib/buildItems';
import {
  deleteScenario,
  fetchScenarios,
  objectiveChanged,
  quotaShareChanged,
  runAllocation,
  saveScenario,
  selectAllocationParams,
  selectAllocationRun,
  selectScenarios,
  strategySelected,
} from '../model/allocationSlice';
import { AllocationTable } from '../ui/AllocationTable';
import { MethodologyCard } from '../ui/MethodologyCard';
import { ProductionCurveChart } from '../ui/ProductionCurveChart';
import { ScenarioHistory } from '../ui/ScenarioHistory';
import { StrategyComparison, StrategyLossChart } from '../ui/StrategyComparison';

const STRATEGY_SHORT = { proportional: 'Пропорц.', priority: 'Приоритет', equalPerHectare: 'На гектар', optimal: 'Оптимум' } as const;

interface Props {
  fields: readonly Field[];
  fieldsStatus: RequestStatus;
  weatherByRegion: Partial<Record<RegionId, WeatherResponse>>;
  weatherStatus: RequestStatus;
  weatherError?: string;
  onRetry: () => void;
  simulationDate: string;
  horizonDays: number;
  volumeUnit: VolumeUnit;
  canSave: boolean;
}

export function AllocationWorkspace(p: Props) {
  const dispatch = useThunkDispatch();
  const params = useSelector(selectAllocationParams);
  const run = useSelector(selectAllocationRun);
  const scenarios = useSelector(selectScenarios);
  const [scenarioName, setScenarioName] = useState('');

  // Pure derivation of optimisation inputs from other features' data (passed in by the page).
  const { items, missingRegions } = useMemo(
    () => buildAllocationItems({ fields: p.fields, weatherByRegion: p.weatherByRegion, horizonDays: p.horizonDays }),
    [p.fields, p.weatherByRegion, p.horizonDays],
  );
  const totalDemand = useMemo(() => items.reduce((a, i) => a + i.demand, 0), [items]);
  const share = useDebounce(params.quotaShare, 200);
  const quota = totalDemand * share;
  const ready = items.length > 0 && missingRegions.length === 0;

  useEffect(() => {
    dispatch(fetchScenarios());
  }, [dispatch]);

  useEffect(() => {
    if (ready) dispatch(runAllocation({ items, quota, objective: params.objective }));
  }, [dispatch, ready, items, quota, params.objective]);

  if (p.fieldsStatus === 'succeeded' && p.fields.length === 0) return <EmptyState title="Нет полей для распределения" description="Добавьте поля в реестр." />;
  if (p.weatherStatus === 'failed' && !ready) return <ErrorState message={p.weatherError ?? 'Нет метеоданных'} onRetry={p.onRetry} />;

  const selected = run.results.find((r) => r.strategy === params.selected);
  const proportional = run.results.find((r) => r.strategy === 'proportional');
  const optimal = run.results.find((r) => r.strategy === 'optimal');
  const gain = optimal && proportional ? optimal.totalRevenue - proportional.totalRevenue : 0;

  return (
    <div className="stack">
      <Card title="Параметры расчёта" subtitle={`Горизонт ${p.horizonDays} дн. от ${p.simulationDate} · потребность считается по прогнозу ET₀ и осадков`}>
        <div className="alloc-params">
          <div className="form-field">
            <label htmlFor="quota">
              Лимит водозабора: <b>{formatPercent(params.quotaShare)}</b> от потребности
            </label>
            <input
              id="quota"
              type="range"
              min={0.1}
              max={1.2}
              step={0.05}
              value={params.quotaShare}
              onChange={(e) => dispatch(quotaShareChanged(Number(e.target.value)))}
            />
            <span className="form-field__hint">
              Суммарная потребность {formatVolume(totalDemand, p.volumeUnit)} · квота <b>{formatVolume(quota, p.volumeUnit)}</b>
            </span>
          </div>
          <SelectInput
            label="Критерий оптимизации"
            value={params.objective}
            onChange={(e) => dispatch(objectiveChanged(e.target.value as AllocationObjective))}
            options={Object.entries(OBJECTIVE_LABELS).map(([value, label]) => ({ value, label }))}
          />
          {p.canSave && (
            <form
              className="form-field"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!run.results.length) return;
                await dispatch(
                  saveScenario({
                    name: scenarioName.trim() || `Квота ${formatPercent(share)} · ${OBJECTIVE_LABELS[params.objective]}`,
                    params: { quota: run.quota, horizonDays: p.horizonDays, objective: params.objective, simulationDate: p.simulationDate },
                    summary: run.results.map((r) => ({
                      strategy: r.strategy,
                      totalRevenue: r.totalRevenue,
                      meanRelativeYield: r.meanRelativeYield,
                      fairness: r.fairness,
                      totalAllocated: r.totalAllocated,
                    })),
                  }),
                );
                setScenarioName('');
              }}
            >
              <label htmlFor="scn">Сохранить сценарий</label>
              <div className="row">
                <input
                  id="scn"
                  className="input"
                  placeholder="Название (необязательно)"
                  value={scenarioName}
                  onChange={(e) => setScenarioName(e.target.value)}
                />
                <Button
                  type="submit"
                  variant="secondary"
                  icon={<Save size={16} />}
                  loading={scenarios.saving}
                  disabled={!run.results.length}
                  aria-label="Сохранить сценарий"
                />
              </div>
            </form>
          )}
        </div>
      </Card>

      {!ready || (run.status === 'loading' && !run.results.length) ? (
        <Card>
          <SkeletonRows rows={8} />
        </Card>
      ) : run.status === 'failed' ? (
        <ErrorState message={run.error ?? ''} />
      ) : (
        selected && (
          <>
            <div className="grid grid--kpi">
              <StatCard
                label="Выделено воды"
                icon={<Waves size={16} />}
                tone="info"
                value={formatVolume(selected.totalAllocated, p.volumeUnit)}
                hint={`${formatPercent(selected.totalDemand ? selected.totalAllocated / selected.totalDemand : 1)} потребности`}
              />
              <StatCard
                label="Ожидаемая выручка"
                icon={<TrendingUp size={16} />}
                tone="success"
                value={formatMoney(selected.totalRevenue)}
                hint={`Потери от дефицита −${formatMoney(selected.totalRevenueLoss)}`}
              />
              <StatCard
                label="Эффект оптимизации"
                icon={<Calculator size={16} />}
                value={`+${formatMoney(gain)}`}
                hint="vs. пропорциональное распределение"
                tone={gain > 0 ? 'success' : 'default'}
              />
              <StatCard
                label="Справедливость (Джейн)"
                icon={<Scale size={16} />}
                value={formatNumber(selected.fairness, 2)}
                hint={`${STRATEGY_LABELS[selected.strategy]}`}
                tone={selected.fairness < 0.7 ? 'warning' : 'default'}
              />
            </div>

            <Card title="Сравнение стратегий" subtitle="Многокритериальная оценка: экономическая эффективность и справедливость · клик по строке — детализация">
              <StrategyComparison results={run.results} selected={params.selected} volumeUnit={p.volumeUnit} onSelect={(s) => dispatch(strategySelected(s))} />
            </Card>
            <div className="grid grid--2">
              <Card title="Потери выручки от дефицита" subtitle="По стратегиям, млн ₸">
                <StrategyLossChart results={run.results} />
              </Card>
              <Card
                title="Водно-производственная функция"
                subtitle={`${OBJECTIVE_LABELS[params.objective]} (${params.objective === 'revenue' ? 'млн ₸' : '% Ym'}) в зависимости от лимита воды, % потребности`}
              >
                <ProductionCurveChart sweep={run.sweep} objective={params.objective} currentShare={share} />
                <p className="muted" style={{ fontSize: 'var(--fs-sm)', marginTop: 8 }}>
                  Кривая оптимизации — верхняя огибающая: при любом лимите она не ниже эвристик. Разрыв между кривыми — экономическая цена неоптимального
                  водораспределения.
                </p>
              </Card>
            </div>

            <Card
              title="Распределение по полям"
              subtitle="Строки отсортированы по предельной ценности воды"
              actions={
                <Tabs
                  label="Стратегия"
                  value={params.selected}
                  onChange={(s) => dispatch(strategySelected(s))}
                  items={ALL_STRATEGIES.map((s) => ({ value: s, label: STRATEGY_SHORT[s] }))}
                />
              }
            >
              <AllocationTable result={selected} volumeUnit={p.volumeUnit} />
            </Card>
          </>
        )
      )}

      <div className="grid grid--2">
        <MethodologyCard />
        <Card title="Сохранённые сценарии" subtitle="Хранятся на сервере (mock REST API)">
          {scenarios.status === 'loading' ? (
            <SkeletonRows rows={3} />
          ) : (
            <ScenarioHistory items={scenarios.items} volumeUnit={p.volumeUnit} onDelete={p.canSave ? (id) => dispatch(deleteScenario(id)) : undefined} />
          )}
        </Card>
      </div>
    </div>
  );
}
