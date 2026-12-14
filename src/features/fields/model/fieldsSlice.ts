import { createAsyncThunk, createEntityAdapter, createSelector, createSlice } from '@reduxjs/toolkit';
import { soilWaterState, type Field } from '@/domain/hydrology';
import { toErrorPayload, type ApiErrorPayload, type FieldInput } from '@/shared/api';
import type { RequestStatus } from '@/shared/lib';
import type { FieldsApi } from '../api/fieldsApi';

/** Normalized storage {ids, entities} — O(1) lookups and predictable immutable updates. */
const adapter = createEntityAdapter<Field>({ sortComparer: (a, b) => a.name.localeCompare(b.name, 'ru') });

export interface FieldsState extends ReturnType<typeof adapter.getInitialState> {
  status: RequestStatus;
  error: string | null;
  mutation: { status: RequestStatus; error: string | null };
  /** Snapshot of optimistically deleted entities for rollback */
  pendingDeletes: Record<string, Field>;
}

export interface FieldsDeps {
  fieldsApi: FieldsApi;
}

type FieldsRoot = { fields: FieldsState };

const initialState: FieldsState = adapter.getInitialState({
  status: 'idle',
  error: null,
  mutation: { status: 'idle', error: null },
  pendingDeletes: {},
});

const createFieldsThunk = createAsyncThunk.withTypes<{ state: FieldsRoot; extra: FieldsDeps; rejectValue: ApiErrorPayload }>();

export const fetchFields = createFieldsThunk(
  'fields/fetchAll',
  async (_: { force?: boolean } | void, { extra, signal, rejectWithValue }) => {
    try {
      return await extra.fieldsApi.list(signal);
    } catch (e) {
      return rejectWithValue(toErrorPayload(e));
    }
  },
  {
    // Avoid duplicate requests when several containers mount at once.
    condition: (arg, { getState }) => {
      const { status } = getState().fields;
      if (status === 'loading') return false;
      return !!arg?.force || status !== 'succeeded';
    },
  },
);

export const createField = createFieldsThunk('fields/create', async (input: FieldInput, { extra, rejectWithValue }) => {
  try {
    return await extra.fieldsApi.create(input);
  } catch (e) {
    return rejectWithValue(toErrorPayload(e));
  }
});

export const updateField = createFieldsThunk('fields/update', async ({ id, patch }: { id: string; patch: Partial<FieldInput> }, { extra, rejectWithValue }) => {
  try {
    return await extra.fieldsApi.update(id, patch);
  } catch (e) {
    return rejectWithValue(toErrorPayload(e));
  }
});

/** Optimistic delete: removed from UI immediately, restored if the server rejects. */
export const deleteField = createFieldsThunk('fields/delete', async (id: string, { extra, rejectWithValue }) => {
  try {
    await extra.fieldsApi.remove(id);
    return id;
  } catch (e) {
    return rejectWithValue(toErrorPayload(e));
  }
});

export const fieldsSlice = createSlice({
  name: 'fields',
  initialState,
  reducers: {
    mutationReset: (state) => {
      state.mutation = { status: 'idle', error: null };
    },
    fieldsInvalidated: (state) => {
      state.status = 'idle';
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchFields.pending, (state) => {
      state.status = 'loading';
      state.error = null;
    })
      .addCase(fetchFields.fulfilled, (state, { payload }) => {
        state.status = 'succeeded';
        adapter.setAll(state, payload);
      })
      .addCase(fetchFields.rejected, (state, { payload, error, meta }) => {
        if (meta.aborted) {
          state.status = 'idle';
          return;
        }
        state.status = 'failed';
        state.error = payload?.message ?? error.message ?? 'Ошибка загрузки';
      });

    for (const thunk of [createField, updateField] as const) {
      b.addCase(thunk.pending, (state) => {
        state.mutation = { status: 'loading', error: null };
      }).addCase(thunk.rejected, (state, { payload }) => {
        state.mutation = { status: 'failed', error: payload?.message ?? 'Не удалось сохранить' };
      });
    }
    b.addCase(createField.fulfilled, (state, { payload }) => {
      state.mutation = { status: 'succeeded', error: null };
      adapter.addOne(state, payload);
    })
      .addCase(updateField.fulfilled, (state, { payload }) => {
        state.mutation = { status: 'succeeded', error: null };
        adapter.upsertOne(state, payload);
      })
      .addCase(deleteField.pending, (state, { meta }) => {
        const entity = state.entities[meta.arg];
        if (entity) state.pendingDeletes[meta.arg] = entity;
        adapter.removeOne(state, meta.arg);
      })
      .addCase(deleteField.fulfilled, (state, { payload }) => {
        delete state.pendingDeletes[payload];
      })
      .addCase(deleteField.rejected, (state, { meta }) => {
        const snapshot = state.pendingDeletes[meta.arg];
        if (snapshot) adapter.addOne(state, snapshot); // rollback
        delete state.pendingDeletes[meta.arg];
      });
  },
});

export const { mutationReset, fieldsInvalidated } = fieldsSlice.actions;

const selectors = adapter.getSelectors<FieldsRoot>((s) => s.fields);
export const selectAllFields = selectors.selectAll;
export const selectFieldById = selectors.selectById;
export const selectFieldsStatus = (s: FieldsRoot) => s.fields.status;
export const selectFieldsError = (s: FieldsRoot) => s.fields.error;
export const selectFieldsMutation = (s: FieldsRoot) => s.fields.mutation;

/** Derived data is computed in memoized selectors, never stored. */
export const selectFieldsWithWaterState = createSelector([selectAllFields], (fields) => fields.map((field) => ({ field, water: soilWaterState(field) })));

export const selectFieldsTotals = createSelector([selectAllFields], (fields) => ({
  count: fields.length,
  area: fields.reduce((a, f) => a + f.area, 0),
  regions: [...new Set(fields.map((f) => f.region))],
}));
