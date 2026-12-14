import { useState, type FormEvent } from 'react';
import type { TaskInput, TaskType } from '@/shared/api';
import { Button, Modal, SelectInput, TextInput } from '@/shared/ui';
import { TYPE_LABELS } from './taskMeta';

interface Props {
  open: boolean;
  fieldOptions: ReadonlyArray<{ value: string; label: string }>;
  preset?: Partial<TaskInput>;
  defaultDate: string;
  defaultAssignee: string;
  saving: boolean;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (input: TaskInput) => void;
}

export function TaskFormModal({ open, fieldOptions, preset, defaultDate, defaultAssignee, saving, serverError, onClose, onSubmit }: Props) {
  const [v, setV] = useState({
    title: preset?.title ?? '',
    fieldId: preset?.fieldId ?? fieldOptions[0]?.value ?? '',
    type: preset?.type ?? ('irrigation' as TaskType),
    dueDate: preset?.dueDate ?? defaultDate,
    volume: preset?.volume ? String(Math.round(preset.volume)) : '',
    assignee: preset?.assignee ?? defaultAssignee,
  });
  const [touched, setTouched] = useState(false);
  const errors = {
    title: v.title.trim().length < 3 ? 'Минимум 3 символа' : undefined,
    fieldId: !v.fieldId ? 'Выберите поле' : undefined,
    volume: v.type === 'irrigation' && !(Number(v.volume) > 0) ? 'Укажите объём > 0' : undefined,
  };
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV((s) => ({ ...s, [k]: e.target.value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (Object.values(errors).some(Boolean)) return;
    onSubmit({
      title: v.title.trim(),
      fieldId: v.fieldId,
      type: v.type,
      status: 'planned',
      dueDate: v.dueDate,
      volume: v.type === 'irrigation' ? Number(v.volume) : undefined,
      assignee: v.assignee.trim() || defaultAssignee,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Новая задача"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button type="submit" form="task-form" loading={saving}>
            Создать
          </Button>
        </>
      }
    >
      <form id="task-form" className="form-grid" onSubmit={submit} noValidate>
        <TextInput className="span-2" label="Название" value={v.title} onChange={set('title')} error={touched ? errors.title : undefined} />
        <SelectInput label="Поле" value={v.fieldId} onChange={set('fieldId')} options={fieldOptions} error={touched ? errors.fieldId : undefined} />
        <SelectInput label="Тип" value={v.type} onChange={set('type')} options={Object.entries(TYPE_LABELS).map(([value, label]) => ({ value, label }))} />
        <TextInput label="Срок" type="date" value={v.dueDate} onChange={set('dueDate')} />
        <TextInput
          label="Объём воды, м³"
          inputMode="numeric"
          value={v.volume}
          onChange={set('volume')}
          disabled={v.type !== 'irrigation'}
          error={touched ? errors.volume : undefined}
        />
        <TextInput className="span-2" label="Исполнитель" value={v.assignee} onChange={set('assignee')} />
        {serverError && (
          <div className="callout callout--warning span-2" role="alert">
            {serverError}
          </div>
        )}
      </form>
    </Modal>
  );
}
