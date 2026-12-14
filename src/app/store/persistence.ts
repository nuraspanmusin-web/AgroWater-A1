import { initialSettings, type SettingsState } from '@/features/settings';
import { storage } from '@/shared/lib';
import type { RootState } from './rootReducer';

const KEY = 'agrowater.state.v1';

interface Persisted {
  token: string | null;
  settings: SettingsState;
  notifications?: RootState['notifications'];
}

/** Only a whitelisted, minimal subset of state is persisted (never server data caches). */
export function loadPersistedState(): Partial<RootState> {
  const saved = storage.get<Persisted | null>(KEY, null);
  if (!saved) return {};
  return {
    auth: { token: saved.token, user: null, initialized: !saved.token, loginStatus: 'idle', loginError: null, profileStatus: 'idle', profileError: null },
    settings: { ...initialSettings, ...saved.settings, devPanelOpen: false },
    ...(saved.notifications ? { notifications: { ...saved.notifications, toasts: [] } } : {}),
  } as Partial<RootState>;
}

export function subscribePersistence(store: { getState: () => RootState; subscribe: (l: () => void) => () => void }) {
  let last: Persisted | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  return store.subscribe(() => {
    const s = store.getState();
    const next: Persisted = { token: s.auth.token, settings: s.settings, notifications: s.notifications };
    if (last && last.token === next.token && last.settings === next.settings && last.notifications === next.notifications) return;
    last = next;
    clearTimeout(timer);
    timer = setTimeout(() => storage.set(KEY, next), 300); // throttle writes
  });
}
