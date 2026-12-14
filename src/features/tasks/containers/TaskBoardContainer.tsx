import { Plus } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import type { IrrigationTask, TaskInput, TaskStatus } from '@/shared/api';
import { useThunkDispatch, type VolumeUnit } from '@/shared/lib';
import { Button, Card, ConfirmDialog, ErrorState, SkeletonRows } from '@/shared/ui';
import { useTasks } from '../hooks/useTasks';
import { createTask, deleteTask, moveTask, saveErrorCleared, selectTaskSaving } from '../model/tasksSlice';
import { TaskBoard } from '../ui/TaskBoard';
import { TaskFormModal } from '../ui/TaskFormModal';

interface Props {
  /** Field list is injected by the page — the tasks feature does not depend on the fields feature */
  fieldOptions: ReadonlyArray<{ value: string; label: string }>;
  fieldFilter?: string;
  today: string;
  volumeUnit: VolumeUnit;
  canEdit: boolean;
  currentUserName: string;
}

export function TaskBoardContainer({ fieldOptions, fieldFilter, today, volumeUnit, canEdit, currentUserName }: Props) {
  const dispatch = useThunkDispatch();
  const { tasks, status, error, reload } = useTasks();
  const saving = useSelector(selectTaskSaving);
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<IrrigationTask | null>(null);

  const columns = useMemo(() => {
    const visible = fieldFilter ? tasks.filter((t) => t.fieldId === fieldFilter) : tasks;
    return {
      planned: visible.filter((t) => t.status === 'planned'),
      inProgress: visible.filter((t) => t.status === 'inProgress'),
      done: visible.filter((t) => t.status === 'done'),
    } satisfies Record<TaskStatus, IrrigationTask[]>;
  }, [tasks, fieldFilter]);

  const names = useMemo(() => new Map(fieldOptions.map((o) => [o.value, o.label])), [fieldOptions]);
  const fieldName = useCallback((id: string) => names.get(id) ?? 'Удалённое поле', [names]);
  const onMove = useCallback((id: string, next: TaskStatus) => dispatch(moveTask({ id, status: next })), [dispatch]);

  const submit = async (input: TaskInput) => {
    const res = await dispatch(createTask(input));
    if (createTask.fulfilled.match(res)) setFormOpen(false);
  };

  return (
    <Card
      title="Задачи полива и обслуживания"
      subtitle={canEdit ? 'Перетаскивайте карточки между колонками или используйте стрелки' : 'Режим просмотра'}
      actions={
        canEdit && (
          <Button icon={<Plus size={16} />} onClick={() => setFormOpen(true)} disabled={fieldOptions.length === 0}>
            Задача
          </Button>
        )
      }
    >
      {status === 'failed' && <ErrorState message={error ?? ''} onRetry={reload} />}
      {status === 'loading' && tasks.length === 0 && <SkeletonRows rows={6} />}
      {status !== 'failed' && (status === 'succeeded' || tasks.length > 0) && (
        <TaskBoard columns={columns} fieldName={fieldName} today={today} volumeUnit={volumeUnit} canEdit={canEdit} onMove={onMove} onDelete={setToDelete} />
      )}
      {formOpen && (
        <TaskFormModal
          open
          fieldOptions={fieldOptions}
          preset={fieldFilter ? { fieldId: fieldFilter } : undefined}
          defaultDate={today}
          defaultAssignee={currentUserName}
          saving={saving.saving}
          serverError={saving.error}
          onClose={() => {
            setFormOpen(false);
            dispatch(saveErrorCleared());
          }}
          onSubmit={submit}
        />
      )}
      <ConfirmDialog
        open={!!toDelete}
        title="Удалить задачу?"
        message={`«${toDelete?.title}» будет удалена без возможности восстановления.`}
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) dispatch(deleteTask(toDelete.id));
          setToDelete(null);
        }}
      />
    </Card>
  );
}
