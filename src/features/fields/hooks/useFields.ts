import { useCallback, useEffect } from 'react';
import { useSelector } from 'react-redux';
import type { Field } from '@/domain/hydrology';
import { useThunkDispatch } from '@/shared/lib';
import { fetchFields, selectAllFields, selectFieldById, selectFieldsError, selectFieldsStatus, type FieldsState } from '../model/fieldsSlice';

/** Reusable data hook: loads fields on mount (once), exposes data + async status + retry. */
export function useFields() {
  const dispatch = useThunkDispatch();
  const fields = useSelector(selectAllFields);
  const status = useSelector(selectFieldsStatus);
  const error = useSelector(selectFieldsError);

  useEffect(() => {
    dispatch(fetchFields());
  }, [dispatch]);

  const reload = useCallback(() => dispatch(fetchFields({ force: true })), [dispatch]);
  return { fields, status, error, reload };
}

export function useField(id: string | undefined): Field | undefined {
  return useSelector((s: { fields: FieldsState }) => (id ? selectFieldById(s, id) : undefined));
}
