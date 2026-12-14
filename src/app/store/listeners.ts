import { createListenerMiddleware, isAnyOf, isRejected, type TypedStartListening } from '@reduxjs/toolkit';
import { CROPS, soilWaterState } from '@/domain/hydrology';
import { saveScenario, scenariosInvalidated } from '@/features/allocation';
import { login, sessionExpired } from '@/features/auth';
import { createField, deleteField, fetchFields, fieldsInvalidated, updateField } from '@/features/fields';
import { notificationAdded } from '@/features/notifications';
import { mockConfigChanged, resetDemoData, simulationDateChanged } from '@/features/settings';
import { createTask, deleteTask, fetchTasks, moveTask, tasksInvalidated } from '@/features/tasks';
import { weatherCacheCleared } from '@/features/weather';
import { formatDate } from '@/shared/lib';
import { configureMockServer } from '@/mocks';
import type { Services } from '../services';
import type { RootState } from './rootReducer';

/**
 * Cross-feature orchestration (Mediator / Observer).
 * Features never import each other: they only emit actions. The application layer
 * listens and reacts — e.g. the notifications module is fed by events of fields, tasks,
 * allocation and auth without any of them knowing that notifications exist.
 */
export const listenerMiddleware = createListenerMiddleware<RootState>();
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const startListening = listenerMiddleware.startListening as TypedStartListening<RootState, any, Services>;

/** Thunks whose errors are shown inline by their own UI (no global toast). */
const SILENT_ERRORS = new Set(['auth/login', 'auth/restoreSession', 'fields/create', 'fields/update', 'tasks/create']);

export function registerListeners() {
  // ---- fields → notifications -------------------------------------------------
  startListening({
    actionCreator: fetchFields.fulfilled,
    effect: (action, api) => {
      if (!api.getState().settings.stressAlerts) return;
      const stressed = action.payload.filter((f) => soilWaterState(f).status === 'stress');
      stressed.forEach((f) =>
        api.dispatch(
          notificationAdded({
            level: 'warning',
            source: 'fields',
            title: `Водный стресс: ${f.name}`,
            message: `Истощение влаги превысило RAW (${CROPS[f.crop].name}). Требуется полив.`,
            dedupeKey: `stress:${f.id}`,
            link: `/fields/${f.id}`,
            toast: stressed.length <= 2,
          }),
        ),
      );
      if (stressed.length > 2) {
        api.dispatch(
          notificationAdded({
            level: 'warning',
            source: 'fields',
            title: 'Полям требуется полив',
            message: `${stressed.length} поля в состоянии водного стресса`,
            dedupeKey: 'stress:summary',
            link: '/fields',
          }),
        );
      }
    },
  });

  startListening({
    actionCreator: updateField.fulfilled,
    effect: ({ payload, meta }, api) => {
      const status = soilWaterState(payload).status;
      if (meta.arg.patch.soilMoisture !== undefined) {
        api.dispatch(
          notificationAdded(
            status === 'stress'
              ? {
                  level: 'warning',
                  source: 'fields',
                  title: `Водный стресс: ${payload.name}`,
                  message: 'Новый замер влажности ниже порога RAW',
                  dedupeKey: `stress:${payload.id}`,
                  link: `/fields/${payload.id}`,
                }
              : {
                  level: 'success',
                  source: 'fields',
                  title: 'Замер влажности сохранён',
                  message: `${payload.name}: θ = ${payload.soilMoisture}`,
                  link: `/fields/${payload.id}`,
                },
          ),
        );
      } else {
        api.dispatch(notificationAdded({ level: 'success', source: 'fields', title: 'Поле обновлено', message: payload.name, link: `/fields/${payload.id}` }));
      }
    },
  });

  startListening({
    actionCreator: createField.fulfilled,
    effect: ({ payload }, api) =>
      void api.dispatch(
        notificationAdded({
          level: 'success',
          source: 'fields',
          title: 'Поле создано',
          message: `${payload.name} · ${payload.area} га`,
          link: `/fields/${payload.id}`,
        }),
      ),
  });

  startListening({
    actionCreator: deleteField.fulfilled,
    effect: (_, api) => {
      api.dispatch(notificationAdded({ level: 'info', source: 'fields', title: 'Поле удалено', message: 'Связанные задачи также удалены', toast: true }));
      api.dispatch(tasksInvalidated());
      api.dispatch(fetchTasks());
    },
  });

  startListening({
    actionCreator: deleteField.rejected,
    effect: ({ payload }, api) =>
      void api.dispatch(
        notificationAdded({
          level: 'error',
          source: 'fields',
          title: 'Удаление отменено',
          message: `${payload?.message ?? 'Ошибка сервера'}. Поле восстановлено (откат оптимистичного обновления).`,
        }),
      ),
  });

  // ---- tasks → notifications ---------------------------------------------------
  startListening({
    actionCreator: createTask.fulfilled,
    effect: ({ payload }, api) =>
      void api.dispatch(
        notificationAdded({
          level: 'success',
          source: 'tasks',
          title: 'Задача создана',
          message: `${payload.title} · срок ${formatDate(payload.dueDate)}`,
          link: '/tasks',
        }),
      ),
  });

  startListening({
    actionCreator: moveTask.fulfilled,
    effect: ({ payload }, api) => {
      if (payload.status === 'done')
        api.dispatch(notificationAdded({ level: 'success', source: 'tasks', title: 'Задача выполнена', message: payload.title, link: '/tasks' }));
    },
  });

  startListening({
    actionCreator: moveTask.rejected,
    effect: ({ payload }, api) =>
      void api.dispatch(
        notificationAdded({
          level: 'error',
          source: 'tasks',
          title: 'Статус не изменён',
          message: `${payload?.message ?? 'Ошибка'}. Карточка возвращена на место.`,
        }),
      ),
  });

  startListening({
    actionCreator: deleteTask.fulfilled,
    effect: (_, api) =>
      void api.dispatch(notificationAdded({ level: 'info', source: 'tasks', title: 'Задача удалена', message: 'Изменения сохранены на сервере' })),
  });

  // ---- allocation / auth / settings -------------------------------------------
  startListening({
    actionCreator: saveScenario.fulfilled,
    effect: ({ payload }, api) =>
      void api.dispatch(notificationAdded({ level: 'success', source: 'allocation', title: 'Сценарий сохранён', message: payload.name, link: '/allocation' })),
  });

  startListening({
    actionCreator: login.fulfilled,
    effect: ({ payload }, api) =>
      void api.dispatch(
        notificationAdded({
          level: 'info',
          source: 'auth',
          title: `Добро пожаловать, ${payload.user.name.split(' ')[0]}!`,
          message: payload.user.position,
          toast: true,
        }),
      ),
  });

  startListening({
    actionCreator: sessionExpired,
    effect: (_, api) =>
      void api.dispatch(
        notificationAdded({ level: 'warning', source: 'auth', title: 'Сессия завершена', message: 'Токен недействителен — выполните вход повторно' }),
      ),
  });

  startListening({
    actionCreator: mockConfigChanged,
    effect: (_, api) => configureMockServer(api.getState().settings.mock),
  });

  startListening({
    actionCreator: simulationDateChanged,
    effect: ({ payload }, api) =>
      void api.dispatch(
        notificationAdded({
          level: 'info',
          source: 'system',
          title: 'Модельная дата изменена',
          message: `Расчёты выполняются на ${formatDate(payload, { day: 'numeric', month: 'long', year: 'numeric' })}`,
          dedupeKey: `simdate:${payload}`,
        }),
      ),
  });

  // Reset demo data → invalidate every server cache and refetch (cache-invalidation pattern).
  startListening({
    actionCreator: resetDemoData.fulfilled,
    effect: async (_, api) => {
      api.dispatch(fieldsInvalidated());
      api.dispatch(tasksInvalidated());
      api.dispatch(scenariosInvalidated());
      api.dispatch(weatherCacheCleared());
      await Promise.all([api.dispatch(fetchFields({ force: true })), api.dispatch(fetchTasks({ force: true }))]);
      api.dispatch(notificationAdded({ level: 'info', source: 'system', title: 'Демо-данные сброшены', message: 'Поля, задачи и сценарии восстановлены' }));
    },
  });

  // ---- global error reporting ----------------------------------------------------
  startListening({
    matcher: isAnyOf(isRejected),
    effect: (action, api) => {
      const a = action as { type: string; meta?: { condition?: boolean; aborted?: boolean }; payload?: { message?: string; status?: number } };
      const base = a.type.replace(/\/rejected$/, '');
      if (a.meta?.condition || a.meta?.aborted || SILENT_ERRORS.has(base)) return;
      if (base === 'fields/delete' || base === 'tasks/move') return; // handled above with rollback message
      if (a.payload?.status === 401) return;
      api.dispatch(
        notificationAdded({
          level: 'error',
          source: base.split('/')[0] ?? 'system',
          title: 'Ошибка запроса',
          message: a.payload?.message ?? 'Неизвестная ошибка',
          dedupeKey: `err:${base}`,
        }),
      );
    },
  });
}
