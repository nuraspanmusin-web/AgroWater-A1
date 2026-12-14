import { useCallback, useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';
import type { RegionId } from '@/domain/hydrology';
import { useThunkDispatch } from '@/shared/lib';
import { fetchWeather, makeSelectWeatherForRegions, type WeatherState } from '../model/weatherSlice';

/**
 * Loads (and caches) weather series for the given regions at the simulation date.
 * Requests are de-duplicated in the thunk `condition`, so many components may call
 * this hook for the same region without extra network traffic.
 */
export function useWeather(regions: readonly RegionId[], date: string) {
  const dispatch = useThunkDispatch();
  const key = [...new Set(regions)].sort().join(',');
  const stableRegions = useMemo(() => (key ? (key.split(',') as RegionId[]) : []), [key]);
  const select = useMemo(makeSelectWeatherForRegions, []);
  const result = useSelector((s: { weather: WeatherState }) => select(s, stableRegions, date));

  useEffect(() => {
    const promises = stableRegions.map((region) => dispatch(fetchWeather({ region, date })));
    return () => promises.forEach((p) => p.abort());
  }, [dispatch, stableRegions, date]);

  const retry = useCallback(() => {
    stableRegions.forEach((region) => dispatch(fetchWeather({ region, date, force: true })));
  }, [dispatch, stableRegions, date]);

  return { ...result, retry };
}
