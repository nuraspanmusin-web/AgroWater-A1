import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth, usePermission } from '@/features/auth';
import { useFields } from '@/features/fields';
import { useSettings } from '@/features/settings';
import { TaskBoardContainer } from '@/features/tasks';
import { useDocumentTitle } from '@/shared/hooks';
import { PageHeader } from '@/shared/ui';

export default function TasksPage() {
  useDocumentTitle('Задачи');
  const { fields } = useFields();
  const { user } = useAuth();
  const settings = useSettings();
  const canEdit = usePermission('tasks:edit');
  // Filter state lives in the URL → shareable links and correct back/forward navigation.
  const [params, setParams] = useSearchParams();
  const fieldFilter = params.get('field') ?? '';
  const fieldOptions = useMemo(() => fields.map((f) => ({ value: f.id, label: f.name })), [fields]);

  return (
    <>
      <PageHeader
        title="Задачи"
        description="Планирование поливов, обследований и обслуживания оросительной сети."
        actions={
          <select
            className="input input--auto"
            aria-label="Фильтр по полю"
            value={fieldFilter}
            onChange={(e) => setParams(e.target.value ? { field: e.target.value } : {})}
          >
            <option value="">Все поля</option>
            {fieldOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        }
      />
      <TaskBoardContainer
        fieldOptions={fieldOptions}
        fieldFilter={fieldFilter || undefined}
        today={settings.simulationDate}
        volumeUnit={settings.volumeUnit}
        canEdit={canEdit}
        currentUserName={user?.name ?? ''}
      />
    </>
  );
}
