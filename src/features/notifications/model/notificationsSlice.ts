import { createEntityAdapter, createSelector, createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit';

export type NotificationLevel = 'info' | 'success' | 'warning' | 'error';

export interface AppNotification {
  id: string;
  level: NotificationLevel;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  /** Which module produced it (fields, tasks, allocation, system…) */
  source: string;
  /** Identical unread notifications with the same key are not duplicated */
  dedupeKey?: string;
  link?: string;
}

export type NewNotification = Pick<AppNotification, 'level' | 'title' | 'message' | 'source'> &
  Partial<Pick<AppNotification, 'dedupeKey' | 'link'>> & { toast?: boolean };

const adapter = createEntityAdapter<AppNotification>({ sortComparer: (a, b) => b.createdAt.localeCompare(a.createdAt) });
const MAX_ITEMS = 100;
const MAX_TOASTS = 4;

export interface NotificationsState extends ReturnType<typeof adapter.getInitialState> {
  toasts: string[];
}

type Root = { notifications: NotificationsState };

export const notificationsSlice = createSlice({
  name: 'notifications',
  initialState: adapter.getInitialState({ toasts: [] }) as NotificationsState,
  reducers: {
    notificationAdded: {
      reducer(state, action: PayloadAction<AppNotification & { toast: boolean }>) {
        const { toast, ...item } = action.payload;
        if (item.dedupeKey && Object.values(state.entities).some((n) => n && !n.read && n.dedupeKey === item.dedupeKey)) return;
        adapter.addOne(state, item);
        if (state.ids.length > MAX_ITEMS) adapter.removeMany(state, state.ids.slice(MAX_ITEMS));
        if (toast) state.toasts = [item.id, ...state.toasts].slice(0, MAX_TOASTS);
      },
      // `prepare` keeps reducers pure: ids and timestamps are generated before reaching the reducer.
      prepare(input: NewNotification) {
        const { toast = true, ...rest } = input;
        return { payload: { ...rest, id: nanoid(), createdAt: new Date().toISOString(), read: false, toast } };
      },
    },
    toastDismissed(state, action: PayloadAction<string>) {
      state.toasts = state.toasts.filter((id) => id !== action.payload);
    },
    notificationRead(state, action: PayloadAction<string>) {
      const n = state.entities[action.payload];
      if (n) n.read = true;
    },
    allNotificationsRead(state) {
      Object.values(state.entities).forEach((n) => n && (n.read = true));
    },
    notificationRemoved(state, action: PayloadAction<string>) {
      adapter.removeOne(state, action.payload);
      state.toasts = state.toasts.filter((id) => id !== action.payload);
    },
    notificationsCleared(state) {
      adapter.removeAll(state);
      state.toasts = [];
    },
  },
});

export const { notificationAdded, toastDismissed, notificationRead, allNotificationsRead, notificationRemoved, notificationsCleared } =
  notificationsSlice.actions;

const selectors = adapter.getSelectors<Root>((s) => s.notifications);
export const selectAllNotifications = selectors.selectAll;
export const selectUnreadCount = createSelector([selectAllNotifications], (items) => items.filter((n) => !n.read).length);
export const selectToasts = createSelector([(s: Root) => s.notifications.toasts, (s: Root) => s.notifications.entities], (ids, entities) =>
  ids.map((id) => entities[id]).filter((n): n is AppNotification => !!n),
);
