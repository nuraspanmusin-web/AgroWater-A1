import { Bell, CheckCheck } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { useOnClickOutside } from '@/shared/hooks';
import { useThunkDispatch } from '@/shared/lib';
import { allNotificationsRead, notificationRead, selectAllNotifications, selectUnreadCount } from '../model/notificationsSlice';
import { NotificationItem } from '../ui/NotificationItem';

export function NotificationBell() {
  const dispatch = useThunkDispatch();
  const unread = useSelector(selectUnreadCount);
  const items = useSelector(selectAllNotifications).slice(0, 6);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useOnClickOutside(ref, close, open);

  return (
    <div className="dropdown" ref={ref}>
      <button
        className={open ? 'icon-btn is-active' : 'icon-btn'}
        onClick={() => setOpen((v) => !v)}
        aria-label={`Уведомления, непрочитанных: ${unread}`}
        aria-expanded={open}
      >
        <Bell size={18} />
        {unread > 0 && <span className="icon-btn__badge">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="dropdown__panel dropdown__panel--wide" role="dialog" aria-label="Уведомления">
          <div className="row row--between dropdown__head">
            <b>Уведомления</b>
            <button className="btn btn--ghost btn--sm" onClick={() => dispatch(allNotificationsRead())} disabled={unread === 0}>
              <CheckCheck size={14} /> <span>Прочитать все</span>
            </button>
          </div>
          <div className="dropdown__list">
            {items.length === 0 && (
              <p className="muted" style={{ padding: 16 }}>
                Уведомлений пока нет
              </p>
            )}
            {items.map((n) => (
              <NotificationItem key={n.id} item={n} compact onRead={(id) => dispatch(notificationRead(id))} />
            ))}
          </div>
          <Link className="dropdown__foot" to="/notifications" onClick={close}>
            Все уведомления →
          </Link>
        </div>
      )}
    </div>
  );
}
