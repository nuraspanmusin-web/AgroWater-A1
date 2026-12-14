import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { createServices } from '@/app/services';
import { setupStore, type AppStore, type RootState } from '@/app/store';
import { sessionExpired } from '@/features/auth';
import { configureMockServer, createInMemoryTransport, mockDb } from '@/mocks';

/**
 * Builds an isolated store wired to the REAL mock API handlers through the in-memory transport.
 * Thanks to DI nothing (fetch, modules) has to be monkey-patched.
 */
export function createTestStore(preloaded?: Partial<RootState>): AppStore {
  mockDb.reset();
  configureMockServer({ latencyMs: 0, errorRate: 0 });
  const ref: { store?: AppStore } = {};
  const services = createServices({
    transport: createInMemoryTransport(),
    getToken: () => ref.store?.getState().auth.token ?? null,
    onUnauthorized: () => {
      if (ref.store?.getState().auth.user) ref.store.dispatch(sessionExpired());
    },
    resetDemoData: () => mockDb.reset(),
  });
  ref.store = setupStore(services, preloaded);
  return ref.store;
}

export function renderWithProviders(ui: ReactElement, { store = createTestStore(), route = '/' }: { store?: AppStore; route?: string } = {}) {
  return {
    store,
    ...render(
      <Provider store={store}>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </Provider>,
    ),
  };
}

export const waitForIdle = () => new Promise((r) => setTimeout(r, 0));
