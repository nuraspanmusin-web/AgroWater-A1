import { Suspense } from 'react';
import { RouterProvider } from 'react-router-dom';
import { PageLoader } from '@/shared/ui';
import { AppProviders } from './providers/AppProviders';
import { router } from './router';
import type { AppStore } from './store';

export function App({ store }: { store: AppStore }) {
  return (
    <AppProviders store={store}>
      <Suspense fallback={<PageLoader />}>
        <RouterProvider router={router} />
      </Suspense>
    </AppProviders>
  );
}
