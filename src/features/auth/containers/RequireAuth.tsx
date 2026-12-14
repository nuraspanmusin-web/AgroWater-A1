import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { PageLoader } from '@/shared/ui';
import { useAuth } from '../hooks/useAuth';

/** Route guard: waits for session restore, then redirects anonymous users to /login. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated, initialized } = useAuth();
  const location = useLocation();
  if (!initialized) return <PageLoader label="Восстановление сессии…" />;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}
