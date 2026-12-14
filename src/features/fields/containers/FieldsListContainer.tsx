import { Plus } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { CROPS, type Field } from '@/domain/hydrology';
import type { FieldInput } from '@/shared/api';
import { formatNumber, useThunkDispatch } from '@/shared/lib';
import { Button, Card, ConfirmDialog, EmptyState, ErrorState, SkeletonRows } from '@/shared/ui';
import { useFieldsView, type FieldsViewState } from '../context/FieldsViewContext';
import { useFields } from '../hooks/useFields';
import { createField, deleteField, mutationReset, selectFieldsMutation, selectFieldsWithWaterState, updateField } from '../model/fieldsSlice';
import { FieldFormModal } from '../ui/FieldFormModal';
import { FieldsTable, type FieldRow } from '../ui/FieldsTable';
import { FieldsToolbar } from '../ui/FieldsToolbar';

export function applyFieldsView(rows: readonly FieldRow[], view: FieldsViewState): FieldRow[] {
  const q = view.search.trim().toLowerCase();
  const filtered = rows.filter(
    ({ field, water }) =>
      (!q || field.name.toLowerCase().includes(q) || CROPS[field.crop].name.toLowerCase().includes(q)) &&
      (view.crop === 'all' || field.crop === view.crop) &&
      (view.region === 'all' || field.region === view.region) &&
      (view.status === 'all' || water.status === view.status),
  );
  const dir = view.sort.dir === 'asc' ? 1 : -1;
  const key = view.sort.key;
  return [...filtered].sort((a, b) => {
    const va = key === 'name' ? a.field.name : key === 'area' ? a.field.area : key === 'priority' ? a.field.priority : a.water.availableShare;
    const vb = key === 'name' ? b.field.name : key === 'area' ? b.field.area : key === 'priority' ? b.field.priority : b.water.availableShare;
    return (typeof va === 'string' ? va.localeCompare(vb as string, 'ru') : (va as number) - (vb as number)) * dir;
  });
}

interface Props {
  simulationDate: string;
  canEdit: boolean;
  canDelete: boolean;
}

/** Smart container: wires store data, async status and dialogs to pure presenters. */
export function FieldsListContainer({ simulationDate, canEdit, canDelete }: Props) {
  const dispatch = useThunkDispatch();
  const { status, error, reload } = useFields();
  const rows = useSelector(selectFieldsWithWaterState);
  const mutation = useSelector(selectFieldsMutation);
  const { state: view, dispatch: viewDispatch } = useFieldsView();

  const [editing, setEditing] = useState<Field | 'new' | null>(null);
  const [toDelete, setToDelete] = useState<Field | null>(null);

  const visible = useMemo(() => applyFieldsView(rows, view), [rows, view]);
  const totalArea = useMemo(() => visible.reduce((a, r) => a + r.field.area, 0), [visible]);

  const onSort = useCallback((key: FieldsViewState['sort']['key']) => viewDispatch({ type: 'sort', key }), [viewDispatch]);
  const onEdit = useCallback((f: Field) => setEditing(f), []);
  const onDelete = useCallback((f: Field) => setToDelete(f), []);

  const closeForm = () => {
    setEditing(null);
    dispatch(mutationReset());
  };

  const submit = async (input: FieldInput) => {
    const action = editing && editing !== 'new' ? await dispatch(updateField({ id: editing.id, patch: input })) : await dispatch(createField(input));
    if (createField.fulfilled.match(action) || updateField.fulfilled.match(action)) closeForm();
  };

  return (
    <Card
      padded={false}
      title="Реестр полей"
      subtitle={status === 'succeeded' ? `${visible.length} полей · ${formatNumber(totalArea)} га` : undefined}
      actions={
        <div className="row row--wrap">
          <Button variant="secondary" disabled={status === 'loading'} onClick={reload}>
            {status === 'loading' ? 'Загрузка…' : 'Обновить'}
          </Button>
          {canEdit && (
            <Button icon={<Plus size={16} />} onClick={() => setEditing('new')}>
              Добавить поле
            </Button>
          )}
        </div>
      }
    >
      <div className="card__body">
        <FieldsToolbar total={rows.length} shown={visible.length} />
        {status === 'loading' && rows.length === 0 && <SkeletonRows rows={6} />}
        {status === 'failed' && <ErrorState message={error ?? 'Ошибка'} onRetry={reload} />}
        {status !== 'failed' && rows.length > 0 && visible.length === 0 && (
          <EmptyState title="Нет полей по фильтру" description="Измените условия фильтрации." />
        )}
        {status === 'succeeded' && rows.length === 0 && (
          <EmptyState title="Поля ещё не добавлены" action={canEdit && <Button onClick={() => setEditing('new')}>Добавить первое поле</Button>} />
        )}
        {visible.length > 0 && (
          <FieldsTable
            rows={visible}
            simulationDate={simulationDate}
            sortKey={view.sort.key}
            sortDir={view.sort.dir}
            canEdit={canEdit}
            canDelete={canDelete}
            onSort={onSort}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        )}
      </div>

      {editing && (
        <FieldFormModal
          open
          key={editing === 'new' ? 'new' : editing.id}
          initial={editing === 'new' ? undefined : editing}
          defaultDate={simulationDate}
          saving={mutation.status === 'loading'}
          serverError={mutation.error}
          onClose={closeForm}
          onSubmit={submit}
        />
      )}
      <ConfirmDialog
        open={!!toDelete}
        title="Удалить поле?"
        message={`Поле «${toDelete?.name}» и связанные задачи будут удалены. Удаление выполняется оптимистично и откатывается при ошибке сервера.`}
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) dispatch(deleteField(toDelete.id));
          setToDelete(null);
        }}
      />
    </Card>
  );
}
