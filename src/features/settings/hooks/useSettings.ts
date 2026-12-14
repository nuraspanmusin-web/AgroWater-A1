import { useSelector } from 'react-redux';
import { selectSettings, type SettingsState } from '../model/settingsSlice';

export const useSettings = (): SettingsState => useSelector(selectSettings);
