import { usePermission } from '@/features/auth';
import { SettingsContainer } from '@/features/settings';
import { useDocumentTitle } from '@/shared/hooks';
import { PageHeader } from '@/shared/ui';

export default function SettingsPage() {
  useDocumentTitle('Настройки');
  const canUseDevTools = usePermission('devtools:use');
  return (
    <>
      <PageHeader title="Настройки" description="Параметры интерфейса и гидрологической модели. Сохраняются между сессиями." />
      <SettingsContainer canUseDevTools={canUseDevTools} />
    </>
  );
}
