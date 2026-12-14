import { CheckCheck, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useThunkDispatch } from '@/shared/lib';
import { Button, Card, EmptyState, Tabs } from '@/shared/ui';
import {
  allNotificationsRead,
  notificationRead,
  notificationRemoved,
  notificationsCleared,
  selectAllNotifications,
  type NotificationLevel,
} from '../model/notificationsSlice';
import { NotificationItem } from '../ui/NotificationItem';

type Filter = 'all' | 'unread' | NotificationLevel;

export function NotificationCenter() {
  const dispatch = useThunkDispatch();
  const items = useSelector(selectAllNotifications);
  const [filter, setFilter] = useState<Filter>('all');

  const visible = useMemo(() => items.filter((n) => filter === 'all' || (filter === 'unread' ? !n.read : n.level === filter)), [items, filter]);
  const count = (f: Filter) => items.filter((n) => f === 'all' || (f === 'unread' ? !n.read : n.level === f)).length;

  return (
    <Card
      title="Журнал событий"
      subtitle="Уведомления формируются слушателями (listener middleware) на события других модулей"
      actions={
        <>
          <Button variant="ghost" size="sm" icon={<CheckCheck size={14} />} onClick={() => dispatch(allNotificationsRead())}>
            Прочитать все
          </Button>
          <Button variant="ghost" size="sm" icon={<Trash2 size={14} />} onClick={() => dispatch(notificationsCleared())} disabled={!items.length}>
            Очистить
          </Button>
        </>
      }
    >
      <div className="stack">
        <Tabs<Filter>
          label="Фильтр уведомлений"
          value={filter}
          onChange={setFilter}
          items={[
            { value: 'all', label: 'Все', count: count('all') },
            { value: 'unread', label: 'Непрочитанные', count: count('unread') },
            { value: 'warning', label: 'Предупреждения', count: count('warning') },
            { value: 'error', label: 'Ошибки', count: count('error') },
            { value: 'success', label: 'Успешные', count: count('success') },
          ]}
        />
        {visible.length === 0 ? (
          <EmptyState title="Здесь пусто" description="События появятся после действий с полями, задачами и расчётами распределения воды." />
        ) : (
          <div className="stack stack--sm">
            {visible.map((n) => (
              <NotificationItem key={n.id} item={n} onRead={(id) => dispatch(notificationRead(id))} onRemove={(id) => dispatch(notificationRemoved(id))} />
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
