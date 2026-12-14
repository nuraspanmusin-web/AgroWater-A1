import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { VolumeUnit } from '@/shared/lib';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface SettingsState {
  theme: ThemeMode;
  volumeUnit: VolumeUnit;
  /** Model date: weather, crop stages and demand are computed relative to it */
  simulationDate: string;
  /** Planning horizon for irrigation demand, days */
  horizonDays: number;
  /** Raise notifications when fields enter water stress */
  stressAlerts: boolean;
  devPanelOpen: boolean;
  mock: { latencyMs: number; errorRate: number };
}

export const initialSettings: SettingsState = {
  theme: 'system',
  volumeUnit: 'thousandM3',
  simulationDate: '2026-07-15',
  horizonDays: 7,
  stressAlerts: true,
  devPanelOpen: false,
  mock: { latencyMs: 450, errorRate: 0 },
};

/** Dependencies this feature needs from the composition root. */
export interface SettingsDeps {
  system: { resetDemoData: () => void };
}

export const resetDemoData = createAsyncThunk.withTypes<{ extra: SettingsDeps }>()('settings/resetDemoData', async (_: void, { extra }) => {
  extra.system.resetDemoData();
});

export const settingsSlice = createSlice({
  name: 'settings',
  initialState: initialSettings,
  reducers: {
    themeChanged(state, action: PayloadAction<ThemeMode>) {
      state.theme = action.payload;
    },
    volumeUnitChanged(state, action: PayloadAction<VolumeUnit>) {
      state.volumeUnit = action.payload;
    },
    simulationDateChanged(state, action: PayloadAction<string>) {
      state.simulationDate = action.payload;
    },
    horizonChanged(state, action: PayloadAction<number>) {
      state.horizonDays = Math.min(14, Math.max(1, Math.round(action.payload)));
    },
    stressAlertsToggled(state) {
      state.stressAlerts = !state.stressAlerts;
    },
    devPanelToggled(state) {
      state.devPanelOpen = !state.devPanelOpen;
    },
    mockConfigChanged(state, action: PayloadAction<Partial<SettingsState['mock']>>) {
      state.mock = { ...state.mock, ...action.payload };
    },
    settingsReset: () => initialSettings,
  },
  selectors: {
    selectSettings: (s) => s,
    selectTheme: (s) => s.theme,
    selectSimulationDate: (s) => s.simulationDate,
    selectHorizonDays: (s) => s.horizonDays,
    selectVolumeUnit: (s) => s.volumeUnit,
    selectDevPanelOpen: (s) => s.devPanelOpen,
    selectMockConfig: (s) => s.mock,
  },
});

export const {
  themeChanged,
  volumeUnitChanged,
  simulationDateChanged,
  horizonChanged,
  stressAlertsToggled,
  devPanelToggled,
  mockConfigChanged,
  settingsReset,
} = settingsSlice.actions;

export const { selectSettings, selectTheme, selectSimulationDate, selectHorizonDays, selectVolumeUnit, selectDevPanelOpen, selectMockConfig } =
  settingsSlice.selectors;
