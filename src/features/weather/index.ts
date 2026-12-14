/** Public API of the `weather` feature. */
export { createWeatherApi, type WeatherApi } from './api/weatherApi';
export { weatherSlice, fetchWeather, weatherCacheCleared, weatherKey, PAST_DAYS, FUTURE_DAYS, type WeatherDeps, type WeatherState } from './model/weatherSlice';
export { useWeather } from './hooks/useWeather';
export { WeatherStrip } from './ui/WeatherStrip';
