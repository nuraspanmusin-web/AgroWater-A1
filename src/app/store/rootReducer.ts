import { combineSlices, type UnknownAction } from '@reduxjs/toolkit';
import { allocationSlice } from '@/features/allocation';
import { authSlice, loggedOut, sessionExpired } from '@/features/auth';
import { fieldsSlice } from '@/features/fields';
import { notificationsSlice } from '@/features/notifications';
import { settingsSlice } from '@/features/settings';
import { tasksSlice } from '@/features/tasks';
import { weatherSlice } from '@/features/weather';

/** Each slice registers under its own `name` key — features stay unaware of the root shape. */
const combined = combineSlices(authSlice, settingsSlice, fieldsSlice, tasksSlice, weatherSlice, allocationSlice, notificationsSlice);

export type RootState = ReturnType<typeof combined>;

/** On logout every user-specific cache is dropped; UI preferences survive. */
export function rootReducer(state: RootState | undefined, action: UnknownAction): RootState {
  if (state && (loggedOut.match(action) || sessionExpired.match(action))) {
    return combined({ settings: state.settings, notifications: state.notifications } as RootState, action);
  }
  return combined(state, action);
}
