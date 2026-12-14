import type { ReactNode } from 'react';
import { cn } from '../lib';

export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'accent';

export function Badge({ tone = 'neutral', children, dot }: { tone?: Tone; children: ReactNode; dot?: boolean }) {
  return <span className={cn('badge', `badge--${tone}`, dot && 'badge--dot')}>{children}</span>;
}
