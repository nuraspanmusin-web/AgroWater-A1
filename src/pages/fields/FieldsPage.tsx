import { usePermission } from '@/features/auth';
import { FieldsListContainer, FieldsViewProvider } from '@/features/fields';
import { useSettings } from '@/features/settings';
import { useDocumentTitle } from '@/shared/hooks';
import { PageHeader } from '@/shared/ui';

export default function FieldsPage() {
  useDocumentTitle('Поля');
  const { simulationDate } = useSettings();
  const canEdit = usePermission('fields:edit');
  const canDelete = usePermission('fields:delete');
  return (
    <>
      <PageHeader title="Поля" description="Реестр орошаемых полей: культура, почва, техника полива и текущий запас почвенной влаги (TAW/RAW по FAO-56)." />
      <FieldsViewProvider>
        <FieldsListContainer simulationDate={simulationDate} canEdit={canEdit} canDelete={canDelete} />
      </FieldsViewProvider>
    </>
  );
}
