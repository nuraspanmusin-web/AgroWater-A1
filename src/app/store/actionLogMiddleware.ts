import type { Middleware } from '@reduxjs/toolkit';
import { actionLog } from '@/shared/lib';

/** Records every dispatched action (with thunk durations) for the in-app DevPanel. */
export const actionLogMiddleware: Middleware = () => (next) => (action) => {
  const a = action as { type?: string; meta?: { requestId?: string } };
  if (typeof a.type === 'string') actionLog.push(a.type, a.meta?.requestId);
  return next(action);
};
