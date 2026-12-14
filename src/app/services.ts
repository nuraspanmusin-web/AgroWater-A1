import { createAuthApi, type AuthDeps } from '@/features/auth';
import { createFieldsApi, type FieldsDeps } from '@/features/fields';
import type { SettingsDeps } from '@/features/settings';
import { createTasksApi, type TasksDeps } from '@/features/tasks';
import { createWeatherApi, type WeatherDeps } from '@/features/weather';
import { createScenariosApi, localAllocationSolver, type AllocationDeps } from '@/features/allocation';
import { createHttpClient, type Transport } from '@/shared/api';
import { runtime } from '@/shared/config/runtime';

/**
 * Composition root — the only place where concrete implementations are chosen.
 * Each feature declares the dependencies it needs (Interface Segregation);
 * `Services` is their intersection and is injected into thunks via `extraArgument`.
 */
export type Services = AuthDeps & FieldsDeps & TasksDeps & WeatherDeps & AllocationDeps & SettingsDeps;

export interface ServicesConfig {
  transport: Transport;
  getToken: () => string | null;
  onUnauthorized: () => void;
  resetDemoData: () => void;
}

export function createServices(config: ServicesConfig): Services {
  const http = createHttpClient({
    baseUrl: runtime.apiBaseUrl,
    transport: config.transport,
    getToken: config.getToken,
    onUnauthorized: config.onUnauthorized,
  });
  return {
    authApi: createAuthApi(http),
    fieldsApi: createFieldsApi(http),
    tasksApi: createTasksApi(http),
    weatherApi: createWeatherApi(http),
    scenariosApi: createScenariosApi(http),
    // Solver port: swap for a Web Worker or server-side LP solver without touching the feature.
    allocationSolver: localAllocationSolver,
    system: { resetDemoData: config.resetDemoData },
  };
}
