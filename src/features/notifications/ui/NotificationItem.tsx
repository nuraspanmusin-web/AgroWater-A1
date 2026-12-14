import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn, timeAgo } from '@/shared/lib';
import type { AppNotification, NotificationLevel } from '../model/notificationsSlice';

export const LEVEL_ICON: Record<NotificationLevel, typeof Info> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
};

export const SOURCE_LABELS: Record<string, string> = {
  fields: 'Поля',
  tasks: 'Задачи',
  allocation: 'Распределение',
  weather: 'Погода',
  auth: 'Доступ',
  system: 'Система',
};

interface Props {
  item: AppNotification;
  onRead?: (id: string) => void;
  onRemove?: (id: string) => void;
  compact?: boolean;
}

export function NotificationItem({ item, onRead, onRemove, compact }: Props) {
  const Icon = LEVEL_ICON[item.level];
  return (
    <div
      className={cn('notice', `notice--${item.level}`, !item.read && 'is-unread', compact && 'notice--compact')}
      onMouseEnter={() => !item.read && onRead?.(item.id)}
    >
      <Icon size={18} className="notice__icon" aria-hidden />
      <div className="notice__body">
        <div className="notice__title">{item.title}</div>
        <div className="notice__msg">{item.message}</div>
        <div className="notice__meta">
          {SOURCE_LABELS[item.source] ?? item.source} · {timeAgo(item.createdAt)}
          {item.link && (
            <>
              {' · '}
              <Link to={item.link}>Открыть</Link>
            </>
          )}
        </div>
      </div>
      {onRemove && (
        <button className="icon-btn icon-btn--sm" onClick={() => onRemove(item.id)} aria-label="Удалить уведомление">
          <X size={14} />
        </button>
      )}
    </div>
  );
}
