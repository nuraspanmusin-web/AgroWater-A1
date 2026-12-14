import { useEffect, type ReactNode } from 'react';
import { Provider } from 'react-redux';
import { restoreSession } from '@/features/auth';
import { ThemeController } from '@/features/settings';
import { Toaster } from '@/features/notifications';
import type { AppStore } from '../store';

/** Bootstraps the session once the store is available. */
function SessionBootstrap({ store }: { store: AppStore }) {
  useEffect(() => {
    const p = store.dispatch(restoreSession());
    return () => p.abort();
  }, [store]);
  return null;
}

export function AppProviders({ store, children }: { store: AppStore; children: ReactNode }) {
  return (
    <Provider store={store}>
      <SessionBootstrap store={store} />
      <ThemeController />
      {children}
      <Toaster />
    </Provider>
  );
}
