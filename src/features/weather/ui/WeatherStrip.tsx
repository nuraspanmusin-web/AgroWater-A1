import { CloudRain, Sun } from 'lucide-react';
import { et0Hargreaves, type WeatherDay } from '@/domain/hydrology';
import { formatDate, formatNumber } from '@/shared/lib';

/** Compact forecast strip: temperature range, rain and reference ET0 per day. */
export function WeatherStrip({ days, latitude, limit = 7 }: { days: readonly WeatherDay[]; latitude: number; limit?: number }) {
  const forecast = days.filter((d) => d.forecast).slice(0, limit);
  return (
    <div className="weather-strip" role="list" aria-label="Прогноз погоды">
      {forecast.map((d) => (
        <div key={d.date} className="weather-day" role="listitem">
          <span className="weather-day__date">{formatDate(d.date, { weekday: 'short', day: 'numeric' })}</span>
          {d.precipitation > 1 ? <CloudRain size={18} className="weather-day__icon is-rain" /> : <Sun size={18} className="weather-day__icon" />}
          <span className="weather-day__t">
            {Math.round(d.tMax)}° <span className="faint">/ {Math.round(d.tMin)}°</span>
          </span>
          <span className="weather-day__p">{d.precipitation > 0 ? `${formatNumber(d.precipitation, 1)} мм` : '—'}</span>
          <span className="weather-day__et">ET₀ {formatNumber(et0Hargreaves(d.tMax, d.tMin, latitude, d.date), 1)}</span>
        </div>
      ))}
    </div>
  );
}
