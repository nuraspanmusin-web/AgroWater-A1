import { Database, FlaskConical, Palette, RotateCcw, Sprout } from 'lucide-react';
import { Button, Card, SelectInput, TextInput } from '@/shared/ui';
import type { SettingsState, ThemeMode } from '../model/settingsSlice';
import type { VolumeUnit } from '@/shared/lib';

export interface SettingsViewProps {
  settings: SettingsState;
  canUseDevTools: boolean;
  resetting: boolean;
  onTheme: (v: ThemeMode) => void;
  onVolumeUnit: (v: VolumeUnit) => void;
  onSimulationDate: (v: string) => void;
  onHorizon: (v: number) => void;
  onToggleStressAlerts: () => void;
  onMock: (patch: Partial<SettingsState['mock']>) => void;
  onResetSettings: () => void;
  onResetData: () => void;
}

/** Presentational component: renders settings, knows nothing about Redux. */
export function SettingsView(p: SettingsViewProps) {
  const s = p.settings;
  return (
    <div className="grid grid--2">
      <Card
        title={
          <span className="row">
            <Palette size={16} /> Интерфейс
          </span>
        }
        subtitle="Тема и единицы измерения"
      >
        <div className="stack">
          <SelectInput
            label="Тема оформления"
            value={s.theme}
            onChange={(e) => p.onTheme(e.target.value as ThemeMode)}
            options={[
              { value: 'system', label: 'Как в системе' },
              { value: 'light', label: 'Светлая' },
              { value: 'dark', label: 'Тёмная' },
            ]}
          />
          <SelectInput
            label="Единицы объёма воды"
            value={s.volumeUnit}
            onChange={(e) => p.onVolumeUnit(e.target.value as VolumeUnit)}
            options={[
              { value: 'thousandM3', label: 'тыс. м³' },
              { value: 'm3', label: 'м³' },
            ]}
          />
        </div>
      </Card>

      <Card
        title={
          <span className="row">
            <Sprout size={16} /> Модель
          </span>
        }
        subtitle="Параметры гидрологического расчёта"
      >
        <div className="stack">
          <TextInput
            label="Дата моделирования"
            type="date"
            value={s.simulationDate}
            onChange={(e) => e.target.value && p.onSimulationDate(e.target.value)}
            hint="Погода, фазы развития культур и потребность в воде рассчитываются относительно этой даты. Вне вегетации (зима) потребность ≈ 0."
          />
          <TextInput
            label={`Горизонт планирования: ${s.horizonDays} дн.`}
            type="range"
            min={1}
            max={14}
            value={s.horizonDays}
            onChange={(e) => p.onHorizon(Number(e.target.value))}
          />
          <label className="row">
            <input type="checkbox" checked={s.stressAlerts} onChange={p.onToggleStressAlerts} />
            Уведомлять о водном стрессе полей (Dr &gt; RAW)
          </label>
        </div>
      </Card>

      {p.canUseDevTools && (
        <Card
          title={
            <span className="row">
              <FlaskConical size={16} /> Режим разработчика
            </span>
          }
          subtitle="Имитация сети mock-сервера — для демонстрации состояний loading / error"
        >
          <div className="stack">
            <TextInput
              label={`Задержка ответа: ${s.mock.latencyMs} мс`}
              type="range"
              min={0}
              max={3000}
              step={50}
              value={s.mock.latencyMs}
              onChange={(e) => p.onMock({ latencyMs: Number(e.target.value) })}
            />
            <TextInput
              label={`Вероятность сбоя сервера: ${Math.round(s.mock.errorRate * 100)} %`}
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={s.mock.errorRate}
              onChange={(e) => p.onMock({ errorRate: Number(e.target.value) })}
              hint="При значении > 0 часть запросов завершается ошибкой 503 — проверьте ErrorState и кнопку «Повторить»."
            />
          </div>
        </Card>
      )}

      <Card
        title={
          <span className="row">
            <Database size={16} /> Данные
          </span>
        }
        subtitle="Сброс состояния демо-стенда"
      >
        <div className="stack">
          <p className="muted">Демо-данные хранятся в mock-базе (localStorage). Сброс вернёт исходные поля, задачи и сценарии.</p>
          <div className="row row--wrap">
            <Button variant="secondary" icon={<RotateCcw size={16} />} onClick={p.onResetSettings}>
              Сбросить настройки
            </Button>
            <Button variant="danger" loading={p.resetting} icon={<Database size={16} />} onClick={p.onResetData}>
              Сбросить демо-данные
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
