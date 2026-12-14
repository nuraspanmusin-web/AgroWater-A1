import { NotificationCenter } from '@/features/notifications';
import { useDocumentTitle } from '@/shared/hooks';
import { PageHeader } from '@/shared/ui';

export default function NotificationsPage() {
  useDocumentTitle('Уведомления');
  return (
    <>
      <PageHeader title="Уведомления" description="Водный стресс полей, результаты операций, ошибки сервера и системные события." />
      <NotificationCenter />
    </>
  );
}
