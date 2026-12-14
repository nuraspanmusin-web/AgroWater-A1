/** Public API of the `settings` feature. Everything else is private to the feature. */
export {
  settingsSlice,
  initialSettings,
  resetDemoData,
  simulationDateChanged,
  horizonChanged,
  mockConfigChanged,
  devPanelToggled,
  themeChanged,
  selectSettings,
  selectSimulationDate,
  selectHorizonDays,
  selectVolumeUnit,
  selectDevPanelOpen,
  selectMockConfig,
  type SettingsState,
  type SettingsDeps,
  type ThemeMode,
} from './model/settingsSlice';
export { useSettings } from './hooks/useSettings';
export { ThemeController } from './containers/ThemeController';
export { ThemeToggle } from './containers/ThemeToggle';
export { SettingsContainer } from './containers/SettingsContainer';
