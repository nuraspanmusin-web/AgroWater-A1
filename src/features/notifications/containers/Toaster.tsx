import { X } from 'lucide-react';
import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useThunkDispatch } from '@/shared/lib';
import { selectToasts, toastDismissed, type AppNotification } from '../model/notificationsSlice';
import { LEVEL_ICON } from '../ui/NotificationItem';

const TTL = 5000;

export function Toaster() {
  const toasts = useSelector(selectToasts);
  return (
    <div className="toaster" aria-live="polite" aria-relevant="additions">
      {toasts.map((t) => (
        <Toast key={t.id} item={t} />
      ))}
    </div>
  );
}

function Toast({ item }: { item: AppNotification }) {
  const dispatch = useThunkDispatch();
  useEffect(() => {
    const id = setTimeout(() => dispatch(toastDismissed(item.id)), item.level === 'error' ? TTL * 1.6 : TTL);
    return () => clearTimeout(id);
  }, [dispatch, item.id, item.level]);
  const Icon = LEVEL_ICON[item.level];
  return (
    <div className={`toast toast--${item.level}`} role={item.level === 'error' ? 'alert' : 'status'}>
      <Icon size={18} className="notice__icon" />
      <div className="notice__body">
        <div className="notice__title">{item.title}</div>
        <div className="notice__msg">{item.message}</div>
      </div>
      <button className="icon-btn icon-btn--sm" onClick={() => dispatch(toastDismissed(item.id))} aria-label="Закрыть">
        <X size={14} />
      </button>
    </div>
  );
}
