import type { ReactNode } from 'react';
import { cn } from '../lib';
import { Skeleton } from './Skeleton';

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  loading?: boolean;
}

export function StatCard({ label, value, hint, icon, tone = 'default', loading }: StatCardProps) {
  return (
    <div className={cn('stat', `stat--${tone}`)}>
      <div className="stat__top">
        <span className="stat__label">{label}</span>
        {icon && (
          <span className="stat__icon" aria-hidden>
            {icon}
          </span>
        )}
      </div>
      <div className="stat__value">{loading ? <Skeleton width="60%" height={28} /> : value}</div>
      {hint && <div className="stat__hint">{hint}</div>}
    </div>
  );
}
