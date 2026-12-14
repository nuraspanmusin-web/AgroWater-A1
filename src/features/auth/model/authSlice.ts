import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { toErrorPayload, type ApiErrorPayload, type User } from '@/shared/api';
import type { AuthApi, ProfilePatch } from '../api/authApi';

export interface AuthState {
  token: string | null;
  user: User | null;
  /** true once the initial session restore attempt has finished */
  initialized: boolean;
  loginStatus: 'idle' | 'loading' | 'failed';
  loginError: string | null;
  profileStatus: 'idle' | 'saving' | 'saved' | 'failed';
  profileError: string | null;
}

export interface AuthDeps {
  authApi: AuthApi;
}

export const initialAuthState: AuthState = {
  token: null,
  user: null,
  initialized: false,
  loginStatus: 'idle',
  loginError: null,
  profileStatus: 'idle',
  profileError: null,
};

const createAuthThunk = createAsyncThunk.withTypes<{ state: { auth: AuthState }; extra: AuthDeps; rejectValue: ApiErrorPayload }>();

export const login = createAuthThunk('auth/login', async (credentials: { email: string; password: string }, { extra, rejectWithValue }) => {
  try {
    return await extra.authApi.login(credentials.email, credentials.password);
  } catch (e) {
    return rejectWithValue(toErrorPayload(e));
  }
});

/** Restores the session from a persisted token (called once on app start). */
export const restoreSession = createAuthThunk(
  'auth/restoreSession',
  async (_: void, { extra, rejectWithValue, signal }) => {
    try {
      return await extra.authApi.me(signal);
    } catch (e) {
      return rejectWithValue(toErrorPayload(e));
    }
  },
  {
    condition: (_, { getState }) => !!getState().auth.token && !getState().auth.user,
    // Emit `rejected` even when skipped, so the app knows the bootstrap has finished.
    dispatchConditionRejection: true,
  },
);

export const updateProfile = createAuthThunk('auth/updateProfile', async (patch: ProfilePatch, { extra, rejectWithValue }) => {
  try {
    return await extra.authApi.updateProfile(patch);
  } catch (e) {
    return rejectWithValue(toErrorPayload(e));
  }
});

export const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  reducers: {
    loggedOut: () => ({ ...initialAuthState, initialized: true }),
    sessionExpired: (state) => {
      state.token = null;
      state.user = null;
      state.initialized = true;
      state.loginError = 'Сессия истекла, войдите снова';
    },
    sessionInitialized: (state) => {
      state.initialized = true;
    },
    profileStatusReset: (state) => {
      state.profileStatus = 'idle';
      state.profileError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.loginStatus = 'loading';
        state.loginError = null;
      })
      .addCase(login.fulfilled, (state, { payload }) => {
        state.loginStatus = 'idle';
        state.token = payload.token;
        state.user = payload.user;
        state.initialized = true;
      })
      .addCase(login.rejected, (state, { payload }) => {
        state.loginStatus = 'failed';
        state.loginError = payload?.message ?? 'Не удалось войти';
      })
      .addCase(restoreSession.fulfilled, (state, { payload }) => {
        state.user = payload;
        state.initialized = true;
      })
      .addCase(restoreSession.rejected, (state, { meta }) => {
        if (meta.aborted) return; // StrictMode remount / unmount — a fresh request follows
        if (meta.condition) {
          state.initialized = true; // nothing to restore
          return;
        }
        state.token = null;
        state.user = null;
        state.initialized = true;
      })
      .addCase(updateProfile.pending, (state) => {
        state.profileStatus = 'saving';
        state.profileError = null;
      })
      .addCase(updateProfile.fulfilled, (state, { payload }) => {
        state.profileStatus = 'saved';
        state.user = payload;
      })
      .addCase(updateProfile.rejected, (state, { payload }) => {
        state.profileStatus = 'failed';
        state.profileError = payload?.message ?? 'Не удалось сохранить профиль';
      });
  },
  selectors: {
    selectAuth: (s) => s,
    selectToken: (s) => s.token,
    selectCurrentUser: (s) => s.user,
    selectIsAuthenticated: (s) => !!s.token && !!s.user,
    selectRole: (s) => s.user?.role,
  },
});

export const { loggedOut, sessionExpired, sessionInitialized, profileStatusReset } = authSlice.actions;
export const { selectAuth, selectToken, selectCurrentUser, selectIsAuthenticated, selectRole } = authSlice.selectors;
