/** Public API of the `fields` feature. */
export { createFieldsApi, type FieldsApi } from './api/fieldsApi';
export {
  fieldsSlice,
  fetchFields,
  createField,
  updateField,
  deleteField,
  fieldsInvalidated,
  selectAllFields,
  selectFieldById,
  selectFieldsStatus,
  selectFieldsWithWaterState,
  selectFieldsTotals,
  type FieldsDeps,
  type FieldsState,
} from './model/fieldsSlice';
export { useFields, useField } from './hooks/useFields';
export { FieldsViewProvider } from './context/FieldsViewContext';
export { FieldsListContainer } from './containers/FieldsListContainer';
export { FieldDetailsContainer } from './containers/FieldDetailsContainer';
export { CropLabel, MoistureBadge } from './ui/labels';
