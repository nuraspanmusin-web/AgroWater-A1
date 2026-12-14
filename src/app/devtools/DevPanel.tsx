import { Activity, Trash2, X } from 'lucide-react';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { useSelector } from 'react-redux';
import { devPanelToggled } from '@/features/settings';
import { runtime, TRANSPORT_LABELS } from '@/shared/config/runtime';
import { actionLog, cn, useThunkDispatch } from '@/shared/lib';
import type { RootState } from '../store';

/**
 * In-app architecture monitor: live timeline of dispatched actions grouped by feature,
 * thunk latencies and a compact view of the normalized store. Used during the defense
 * to demonstrate predictable, traceable state updates and inter-module communication.
 */
export function DevPanel() {
  const dispatch = useThunkDispatch();
  const entries = useSyncExternalStore(actionLog.subscribe, actionLog.getSnapshot);
  const state = useSelector((s: RootState) => s);
  const [feature, setFeature] = useState<string>('all');

  const features = useMemo(() => ['all', ...new Set(entries.map((e) => e.feature))], [entries]);
  const visible = feature === 'all' ? entries : entries.filter((e) => e.feature === feature);

  const summary = [
    ['auth', state.auth.user ? `${state.auth.user.role} · ${state.auth.user.email}` : 'anonymous'],
    ['fields', `${state.fields.ids.length} entities · ${state.fields.status}`],
    ['tasks', `${state.tasks.ids.length} entities · ${state.tasks.status}`],
    ['weather', `${Object.keys(state.weather.entries).length} cached series`],
    ['allocation', `${state.allocation.run.results.length} strategies · ${state.allocation.run.status}`],
    ['notifications', `${state.notifications.ids.length} items`],
    ['settings', `${state.settings.theme} · ${state.settings.simulationDate}`],
  ];

  return (
    <aside className="devpanel" aria-label="Монитор архитектуры">
      <header className="devpanel__head">
        <span className="row">
          <Activity size={16} /> <b>Монитор Redux</b> <span className="faint">· {TRANSPORT_LABELS[runtime.transport]}</span>
        </span>
        <span className="row">
          <select className="input input--sm" value={feature} onChange={(e) => setFeature(e.target.value)} aria-label="Фильтр по модулю">
            {features.map((f) => (
              <option key={f} value={f}>
                {f === 'all' ? 'все модули' : f}
              </option>
            ))}
          </select>
          <button className="icon-btn icon-btn--sm" onClick={() => actionLog.clear()} aria-label="Очистить журнал">
            <Trash2 size={14} />
          </button>
          <button className="icon-btn icon-btn--sm" onClick={() => dispatch(devPanelToggled())} aria-label="Закрыть панель">
            <X size={16} />
          </button>
        </span>
      </header>
      <div className="devpanel__body">
        <ol className="devpanel__log">
          {visible.map((e) => (
            <li key={e.id} className={cn('devpanel__entry', `is-${e.phase}`)}>
              <span className="mono faint">{new Date(e.at).toLocaleTimeString('ru-RU')}</span>
              <span className="devpanel__feature">{e.feature}</span>
              <span className="mono devpanel__type">{e.type}</span>
              {e.durationMs !== undefined && <span className="mono faint">{Math.round(e.durationMs)} мс</span>}
            </li>
          ))}
          {visible.length === 0 && <li className="faint">Действий пока нет — взаимодействуйте с приложением.</li>}
        </ol>
        <dl className="devpanel__state">
          {summary.map(([k, v]) => (
            <div key={k}>
              <dt className="mono">state.{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </aside>
  );
}
