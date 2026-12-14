import { cn } from '../lib';

export function ProgressBar({
  value,
  tone = 'primary',
  label,
  marker,
}: {
  value: number;
  tone?: 'primary' | 'success' | 'warning' | 'danger';
  label?: string;
  marker?: number;
}) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={cn('progress__bar', `progress__bar--${tone}`)} style={{ width: `${pct}%` }} />
      {marker !== undefined && <div className="progress__marker" style={{ left: `${Math.min(100, marker * 100)}%` }} />}
    </div>
  );
}
