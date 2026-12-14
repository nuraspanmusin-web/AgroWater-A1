import { Boxes, GitBranch, Layers, ShieldCheck } from 'lucide-react';
import { useSelector } from 'react-redux';
import { runtime, TRANSPORT_LABELS } from '@/shared/config/runtime';
import { useDocumentTitle } from '@/shared/hooks';
import { Badge, Card, PageHeader } from '@/shared/ui';
import diagramUrl from './architecture.svg';

const MODULES = [
  { name: 'auth', role: 'Аутентификация, сессия, профиль, RBAC', state: 'Redux slice', api: '/auth/login, /auth/me, /users/me' },
  { name: 'fields', role: 'Реестр полей, водный баланс поля', state: 'Entity adapter + Context (фильтры)', api: '/fields' },
  { name: 'tasks', role: 'Канбан задач полива и обслуживания', state: 'Entity adapter, optimistic', api: '/tasks' },
  { name: 'weather', role: 'Метеоданные и прогноз (кэш по региону/дате)', state: 'Normalized cache', api: '/weather' },
  { name: 'allocation', role: 'Оптимизация распределения воды, сценарии', state: 'Redux slice + Solver port', api: '/scenarios' },
  { name: 'analytics', role: 'Дашборд: KPI и графики', state: 'Без состояния (pure model)', api: '—' },
  { name: 'notifications', role: 'Центр уведомлений и тосты', state: 'Entity adapter', api: '— (события store)' },
  { name: 'settings', role: 'Тема, единицы, модельная дата, dev-режим', state: 'Redux slice (persisted)', api: '—' },
];

const PATTERNS = [
  ['Feature-based architecture', 'Код сгруппирован по бизнес-возможностям; у каждой фичи публичный API (index.ts). Глубокие импорты запрещены ESLint.'],
  ['Container / Presenter', 'Контейнеры подключаются к store и хукам; презентеры — чистые компоненты на props, мемоизированы (React.memo).'],
  [
    'Dependency Injection',
    'Сервисы создаются в composition root и передаются в thunk через extraArgument. Фича объявляет только нужный ей интерфейс (FieldsDeps…).',
  ],
  ['Ports & Adapters', 'Transport (fetch / MSW in-memory) и AllocationSolver (локальный / серверный) — сменные адаптеры без изменений фич.'],
  ['Mediator (listener middleware)', 'Фичи не знают друг о друге: app-слой слушает их события и порождает уведомления, инвалидирует кэши.'],
  ['State colocation', 'Глобальное (RTK) → фича-контекст (Context + useReducer) → локальное (useState) — состояние живёт на минимально необходимом уровне.'],
  ['Optimistic UI', 'Удаление поля и перемещение задачи применяются сразу и откатываются при ошибке сервера.'],
];

export default function ArchitecturePage() {
  useDocumentTitle('Архитектура');
  const keys = useSelector((s: object) => Object.keys(s));
  return (
    <>
      <PageHeader title="Архитектура приложения" description="Живая документация: схема модулей, паттерны и текущая конфигурация среды выполнения." />
      <div className="stack">
        <div className="grid grid--kpi">
          <Card>
            <div className="row">
              <Layers size={18} /> <b>5 слоёв</b>
            </div>
            <p className="muted">app → pages → features → shared → domain</p>
          </Card>
          <Card>
            <div className="row">
              <Boxes size={18} /> <b>{MODULES.length} функциональных модулей</b>
            </div>
            <p className="muted">независимая разработка и тестирование</p>
          </Card>
          <Card>
            <div className="row">
              <GitBranch size={18} /> <b>Транспорт API</b>
            </div>
            <p className="muted">{TRANSPORT_LABELS[runtime.transport]}</p>
          </Card>
          <Card>
            <div className="row">
              <ShieldCheck size={18} /> <b>state: {keys.length} срезов</b>
            </div>
            <p className="muted mono" style={{ fontSize: 'var(--fs-xs)' }}>
              {keys.join(' · ')}
            </p>
          </Card>
        </div>

        <Card title="Схема архитектуры" subtitle="Зависимости направлены только вниз; связь между фичами — через события store и композицию на уровне страниц">
          <a href={diagramUrl} target="_blank" rel="noreferrer">
            <img className="diagram" src={diagramUrl} alt="Диаграмма слоёв и модулей приложения AgroWater" />
          </a>
        </Card>

        <div className="grid grid--2">
          <Card title="Модули (features)" padded={false}>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Модуль</th>
                    <th>Ответственность</th>
                    <th>Состояние</th>
                    <th>REST</th>
                  </tr>
                </thead>
                <tbody>
                  {MODULES.map((m) => (
                    <tr key={m.name}>
                      <td>
                        <Badge tone="accent">{m.name}</Badge>
                      </td>
                      <td>{m.role}</td>
                      <td className="muted">{m.state}</td>
                      <td className="mono faint" style={{ fontSize: 'var(--fs-xs)' }}>
                        {m.api}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <Card title="Применённые паттерны">
            <dl className="patterns">
              {PATTERNS.map(([t, d]) => (
                <div key={t}>
                  <dt>{t}</dt>
                  <dd>{d}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
      </div>
    </>
  );
}
