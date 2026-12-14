import { useState } from 'react';
import { useThunkDispatch } from '@/shared/lib';
import { useSettings } from '../hooks/useSettings';
import {
  horizonChanged,
  mockConfigChanged,
  resetDemoData,
  settingsReset,
  simulationDateChanged,
  stressAlertsToggled,
  themeChanged,
  volumeUnitChanged,
} from '../model/settingsSlice';
import { SettingsView } from '../ui/SettingsView';

/** Container: binds the store to the presentational SettingsView. */
export function SettingsContainer({ canUseDevTools }: { canUseDevTools: boolean }) {
  const dispatch = useThunkDispatch();
  const settings = useSettings();
  const [resetting, setResetting] = useState(false);

  return (
    <SettingsView
      settings={settings}
      canUseDevTools={canUseDevTools}
      resetting={resetting}
      onTheme={(v) => dispatch(themeChanged(v))}
      onVolumeUnit={(v) => dispatch(volumeUnitChanged(v))}
      onSimulationDate={(v) => dispatch(simulationDateChanged(v))}
      onHorizon={(v) => dispatch(horizonChanged(v))}
      onToggleStressAlerts={() => dispatch(stressAlertsToggled())}
      onMock={(patch) => dispatch(mockConfigChanged(patch))}
      onResetSettings={() => dispatch(settingsReset())}
      onResetData={async () => {
        setResetting(true);
        await dispatch(resetDemoData());
        setResetting(false);
      }}
    />
  );
}
