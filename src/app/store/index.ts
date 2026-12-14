import { configureStore } from '@reduxjs/toolkit';
import type { Services } from '../services';
import { actionLogMiddleware } from './actionLogMiddleware';
import { listenerMiddleware, registerListeners } from './listeners';
import { rootReducer, type RootState } from './rootReducer';

let listenersRegistered = false;

/** Store factory (not a singleton) — tests create isolated stores with fake services. */
export function setupStore(services: Services, preloadedState?: Partial<RootState>) {
  if (!listenersRegistered) {
    registerListeners();
    listenersRegistered = true;
  }
  return configureStore({
    reducer: rootReducer,
    preloadedState: preloadedState as RootState | undefined,
    middleware: (getDefault) =>
      getDefault({ thunk: { extraArgument: services } })
        .prepend(listenerMiddleware.middleware)
        .concat(actionLogMiddleware),
    devTools: { name: 'AgroWater' },
  });
}

export type AppStore = ReturnType<typeof setupStore>;
export type AppDispatch = AppStore['dispatch'];
export type { RootState };
