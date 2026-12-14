import { describe, expect, it } from 'vitest';
import { login, loggedOut, restoreSession } from '@/features/auth';
import { deleteField, fetchFields, updateField } from '@/features/fields';
import { moveTask, fetchTasks } from '@/features/tasks';
import { fetchWeather } from '@/features/weather';
import { configureMockServer } from '@/mocks';
import { createTestStore } from '@/test/utils';

const asAgronomist = async () => {
  const store = createTestStore();
  await store.dispatch(login({ email: 'agronom@agrowater.kz', password: 'demo123' }));
  return store;
};

describe('store integration (store + thunks + mock REST API)', () => {
  it('logs in and keeps the token and user', async () => {
    const store = await asAgronomist();
    expect(store.getState().auth.user?.role).toBe('agronomist');
    expect(store.getState().auth.token).toBeTruthy();
  });

  it('rejects wrong credentials with a readable message', async () => {
    const store = createTestStore();
    await store.dispatch(login({ email: 'agronom@agrowater.kz', password: 'wrong!' }));
    expect(store.getState().auth.loginStatus).toBe('failed');
    expect(store.getState().auth.loginError).toMatch(/Неверный/);
  });

  it('loads fields: loading → succeeded, normalized entities', async () => {
    const store = await asAgronomist();
    const p = store.dispatch(fetchFields());
    expect(store.getState().fields.status).toBe('loading');
    await p;
    expect(store.getState().fields.status).toBe('succeeded');
    expect(store.getState().fields.ids).toHaveLength(8);
  });

  it('de-duplicates concurrent requests via thunk condition', async () => {
    const store = await asAgronomist();
    const [a, b] = [store.dispatch(fetchFields()), store.dispatch(fetchFields())];
    await Promise.all([a, b]);
    expect(b.requestId).toBeDefined();
    const second = await b;
    expect(second.meta.requestStatus).toBe('rejected'); // skipped by condition
  });

  it('independent modules communicate through events: stressed fields produce notifications', async () => {
    const store = await asAgronomist();
    await store.dispatch(fetchFields());
    const titles = Object.values(store.getState().notifications.entities).map((n) => n!.title);
    expect(titles.some((t) => t.startsWith('Водный стресс'))).toBe(true);
  });

  it('a new moisture reading below RAW raises a stress warning (dedupe key)', async () => {
    const store = await asAgronomist();
    await store.dispatch(fetchFields());
    await store.dispatch(updateField({ id: 'fld_3', patch: { soilMoisture: 0.23 } }));
    const n = Object.values(store.getState().notifications.entities).filter((x) => x!.dedupeKey === 'stress:fld_3');
    expect(n).toHaveLength(1);
  });

  it('optimistic delete is rolled back when the server forbids it (agronomist ≠ admin)', async () => {
    const store = await asAgronomist();
    await store.dispatch(fetchFields());
    const p = store.dispatch(deleteField('fld_1'));
    expect(store.getState().fields.entities.fld_1).toBeUndefined(); // removed optimistically
    await p;
    expect(store.getState().fields.entities.fld_1).toBeDefined(); // restored
    const errors = Object.values(store.getState().notifications.entities).filter((n) => n!.level === 'error');
    expect(errors[0]?.title).toBe('Удаление отменено');
  });

  it('optimistic task move is committed on success', async () => {
    const store = await asAgronomist();
    await store.dispatch(fetchTasks());
    await store.dispatch(moveTask({ id: 'tsk_1', status: 'done' }));
    expect(store.getState().tasks.entities.tsk_1?.status).toBe('done');
    expect(Object.values(store.getState().notifications.entities).some((n) => n!.title === 'Задача выполнена')).toBe(true);
  });

  it('surfaces server failures as error state + global notification, then recovers on retry', async () => {
    const store = await asAgronomist();
    configureMockServer({ errorRate: 1 });
    await store.dispatch(fetchFields());
    expect(store.getState().fields.status).toBe('failed');
    expect(store.getState().fields.error).toMatch(/503|недоступен/);
    configureMockServer({ errorRate: 0 });
    await store.dispatch(fetchFields({ force: true }));
    expect(store.getState().fields.status).toBe('succeeded');
  });

  it('caches weather per region/date', async () => {
    const store = await asAgronomist();
    await store.dispatch(fetchWeather({ region: 'kyzylorda', date: '2026-07-15' }));
    const again = await store.dispatch(fetchWeather({ region: 'kyzylorda', date: '2026-07-15' }));
    expect(again.meta.requestStatus).toBe('rejected'); // condition → served from cache
    expect(store.getState().weather.entries['kyzylorda|2026-07-15']?.data?.days).toHaveLength(44);
  });

  it('logout clears user-specific caches but keeps preferences', async () => {
    const store = await asAgronomist();
    await store.dispatch(fetchFields());
    store.dispatch(loggedOut());
    expect(store.getState().fields.ids).toHaveLength(0);
    expect(store.getState().auth.token).toBeNull();
    expect(store.getState().settings.simulationDate).toBe('2026-07-15');
  });

  it('invalid persisted token is discarded during session restore', async () => {
    const store = createTestStore({
      auth: { token: btoa('ghost:1'), user: null, initialized: false, loginStatus: 'idle', loginError: null, profileStatus: 'idle', profileError: null },
    });
    await store.dispatch(restoreSession());
    expect(store.getState().auth.token).toBeNull();
    expect(store.getState().auth.initialized).toBe(true);
  });
});
