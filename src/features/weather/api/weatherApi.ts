import type { RegionId } from '@/domain/hydrology';
import type { HttpClient, WeatherResponse } from '@/shared/api';

export function createWeatherApi(http: HttpClient) {
  return {
    getSeries: (params: { region: RegionId; date: string; past: number; future: number }, signal?: AbortSignal) =>
      http.get<WeatherResponse>('/weather', { query: params, signal }),
  };
}

export type WeatherApi = ReturnType<typeof createWeatherApi>;
