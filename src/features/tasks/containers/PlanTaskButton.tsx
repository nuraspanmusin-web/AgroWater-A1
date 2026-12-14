import { CalendarPlus } from 'lucide-react';
import { useState } from 'react';
import { useSelector } from 'react-redux';
import type { TaskInput } from '@/shared/api';
import { useThunkDispatch } from '@/shared/lib';
import { Button } from '@/shared/ui';
import { createTask, saveErrorCleared, selectTaskSaving } from '../model/tasksSlice';
import { TaskFormModal } from '../ui/TaskFormModal';

interface Props {
  field: { id: string; name: string };
  preset: Partial<TaskInput>;
  today: string;
  currentUserName: string;
}

/** Entry point other pages use to schedule work for a field without knowing tasks internals. */
export function PlanTaskButton({ field, preset, today, currentUserName }: Props) {
  const dispatch = useThunkDispatch();
  const saving = useSelector(selectTaskSaving);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" size="sm" icon={<CalendarPlus size={15} />} onClick={() => setOpen(true)}>
        Запланировать полив
      </Button>
      {open && (
        <TaskFormModal
          open
          fieldOptions={[{ value: field.id, label: field.name }]}
          preset={{ fieldId: field.id, type: 'irrigation', ...preset }}
          defaultDate={today}
          defaultAssignee={currentUserName}
          saving={saving.saving}
          serverError={saving.error}
          onClose={() => {
            setOpen(false);
            dispatch(saveErrorCleared());
          }}
          onSubmit={async (input) => {
            const res = await dispatch(createTask(input));
            if (createTask.fulfilled.match(res)) setOpen(false);
          }}
        />
      )}
    </>
  );
}
