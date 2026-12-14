import { sessionExpired } from '@/features/auth';
import { configureMockServer, mockDb } from '@/mocks';
import type { Transport } from '@/shared/api';
import { createServices } from './services';
import { setupStore, type AppStore } from './store';
import { loadPersistedState, subscribePersistence } from './store/persistence';

/** Wires services ⇄ store (the token getter and 401 handler need the store, the store needs services). */
export function createAppStore(transport: Transport): AppStore {
  // Late-bound reference: services are created before the store but read it lazily.
  const ref: { store?: AppStore } = {};
  const services = createServices({
    transport,
    getToken: () => ref.store?.getState().auth.token ?? null,
    onUnauthorized: () => {
      if (ref.store?.getState().auth.user) ref.store.dispatch(sessionExpired());
    },
    resetDemoData: () => mockDb.reset(),
  });
  const store = setupStore(services, loadPersistedState());
  ref.store = store;
  subscribePersistence(store);
  configureMockServer(store.getState().settings.mock);
  return store;
}
