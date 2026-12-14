import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit';
import type { RegionId } from '@/domain/hydrology';
import { toErrorPayload, type ApiErrorPayload, type WeatherResponse } from '@/shared/api';
import type { RequestStatus } from '@/shared/lib';
import type { WeatherApi } from '../api/weatherApi';

export const PAST_DAYS = 30;
export const FUTURE_DAYS = 14;

export interface WeatherEntry {
  status: RequestStatus;
  data?: WeatherResponse;
  error?: string;
  fetchedAt?: number;
}

/** Normalized cache: key = `${region}|${date}` (like RTK Query's cache keys). */
export interface WeatherState {
  entries: Record<string, WeatherEntry>;
}

export interface WeatherDeps {
  weatherApi: WeatherApi;
}

const STALE_MS = 5 * 60_000;
export const weatherKey = (region: RegionId, date: string) => `${region}|${date}`;

export const fetchWeather = createAsyncThunk.withTypes<{ state: { weather: WeatherState }; extra: WeatherDeps; rejectValue: ApiErrorPayload }>()(
  'weather/fetch',
  async ({ region, date }: { region: RegionId; date: string; force?: boolean }, { extra, rejectWithValue, signal }) => {
    try {
      return await extra.weatherApi.getSeries({ region, date, past: PAST_DAYS, future: FUTURE_DAYS }, signal);
    } catch (e) {
      return rejectWithValue(toErrorPayload(e));
    }
  },
  {
    // De-duplication & caching: skip if already loading or fresh.
    condition: ({ region, date, force }, { getState }) => {
      const entry = getState().weather.entries[weatherKey(region, date)];
      if (!entry || force) return entry?.status !== 'loading';
      if (entry.status === 'loading') return false;
      return !(entry.status === 'succeeded' && Date.now() - (entry.fetchedAt ?? 0) < STALE_MS);
    },
  },
);

export const weatherSlice = createSlice({
  name: 'weather',
  initialState: { entries: {} } as WeatherState,
  reducers: {
    weatherCacheCleared: (state) => {
      state.entries = {};
    },
  },
  extraReducers: (b) =>
    b
      .addCase(fetchWeather.pending, (state, { meta }) => {
        const key = weatherKey(meta.arg.region, meta.arg.date);
        state.entries[key] = { ...state.entries[key], status: 'loading', error: undefined };
      })
      .addCase(fetchWeather.fulfilled, (state, { meta, payload }) => {
        state.entries[weatherKey(meta.arg.region, meta.arg.date)] = { status: 'succeeded', data: payload, fetchedAt: Date.now() };
      })
      .addCase(fetchWeather.rejected, (state, { meta, payload, error }) => {
        if (meta.aborted) return;
        const key = weatherKey(meta.arg.region, meta.arg.date);
        state.entries[key] = { ...state.entries[key], status: 'failed', error: payload?.message ?? error.message };
      }),
  selectors: {
    selectWeatherEntries: (s) => s.entries,
  },
});

export const { weatherCacheCleared } = weatherSlice.actions;
export const { selectWeatherEntries } = weatherSlice.selectors;

/** Memoized selector factory: weather for a set of regions at a date. */
export const makeSelectWeatherForRegions = () =>
  createSelector(
    [
      selectWeatherEntries,
      (_: { weather: WeatherState }, regions: readonly RegionId[]) => regions,
      (_: { weather: WeatherState }, __: readonly RegionId[], date: string) => date,
    ],
    (entries, regions, date) => {
      const byRegion: Partial<Record<RegionId, WeatherResponse>> = {};
      let status: RequestStatus = regions.length ? 'succeeded' : 'idle';
      let error: string | undefined;
      for (const region of regions) {
        const entry = entries[weatherKey(region, date)];
        if (entry?.data) byRegion[region] = entry.data;
        if (!entry || entry.status === 'loading' || entry.status === 'idle') status = status === 'failed' ? status : 'loading';
        if (entry?.status === 'failed') {
          status = 'failed';
          error = entry.error;
        }
      }
      return { byRegion, status, error };
    },
  );
