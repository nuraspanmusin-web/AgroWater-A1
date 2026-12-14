import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AllocationItem, AllocationObjective, AllocationResult, AllocationStrategy, SweepPoint } from '@/domain/hydrology';
import { toErrorPayload, type ApiErrorPayload, type Scenario } from '@/shared/api';
import type { RequestStatus } from '@/shared/lib';
import type { ScenarioInput, ScenariosApi } from '../api/scenariosApi';
import type { AllocationSolver, SolveRequest } from '../lib/solver';

export interface AllocationState {
  params: { quotaShare: number; objective: AllocationObjective; selected: AllocationStrategy };
  run: {
    status: RequestStatus;
    error: string | null;
    requestId: string | null;
    items: AllocationItem[];
    results: AllocationResult[];
    sweep: SweepPoint[];
    quota: number;
    computedAt: string | null;
  };
  scenarios: { status: RequestStatus; items: Scenario[]; saving: boolean; error: string | null };
}

export interface AllocationDeps {
  allocationSolver: AllocationSolver;
  scenariosApi: ScenariosApi;
}

const initialState: AllocationState = {
  params: { quotaShare: 0.6, objective: 'revenue', selected: 'optimal' },
  run: { status: 'idle', error: null, requestId: null, items: [], results: [], sweep: [], quota: 0, computedAt: null },
  scenarios: { status: 'idle', items: [], saving: false, error: null },
};

type Root = { allocation: AllocationState };
const createAllocationThunk = createAsyncThunk.withTypes<{ state: Root; extra: AllocationDeps; rejectValue: ApiErrorPayload }>();

export const runAllocation = createAllocationThunk('allocation/run', async (request: SolveRequest, { extra, rejectWithValue }) => {
  try {
    const response = await extra.allocationSolver.solve(request);
    return { ...response, items: request.items, quota: request.quota };
  } catch (e) {
    return rejectWithValue(toErrorPayload(e));
  }
});

export const fetchScenarios = createAllocationThunk(
  'allocation/fetchScenarios',
  async (_: void, { extra, rejectWithValue, signal }) => {
    try {
      return await extra.scenariosApi.list(signal);
    } catch (e) {
      return rejectWithValue(toErrorPayload(e));
    }
  },
  { condition: (_, { getState }) => getState().allocation.scenarios.status === 'idle' || getState().allocation.scenarios.status === 'failed' },
);

export const saveScenario = createAllocationThunk('allocation/saveScenario', async (input: ScenarioInput, { extra, rejectWithValue }) => {
  try {
    return await extra.scenariosApi.save(input);
  } catch (e) {
    return rejectWithValue(toErrorPayload(e));
  }
});

export const deleteScenario = createAllocationThunk('allocation/deleteScenario', async (id: string, { extra, rejectWithValue }) => {
  try {
    await extra.scenariosApi.remove(id);
    return id;
  } catch (e) {
    return rejectWithValue(toErrorPayload(e));
  }
});

export const allocationSlice = createSlice({
  name: 'allocation',
  initialState,
  reducers: {
    quotaShareChanged(state, action: PayloadAction<number>) {
      state.params.quotaShare = Math.min(1.2, Math.max(0, action.payload));
    },
    objectiveChanged(state, action: PayloadAction<AllocationObjective>) {
      state.params.objective = action.payload;
    },
    strategySelected(state, action: PayloadAction<AllocationStrategy>) {
      state.params.selected = action.payload;
    },
    scenariosInvalidated(state) {
      state.scenarios.status = 'idle';
    },
  },
  extraReducers: (b) =>
    b
      .addCase(runAllocation.pending, (s, { meta }) => {
        s.run.status = 'loading';
        s.run.error = null;
        s.run.requestId = meta.requestId;
      })
      .addCase(runAllocation.fulfilled, (s, { payload, meta }) => {
        if (s.run.requestId !== meta.requestId) return; // ignore stale responses (race condition guard)
        s.run = {
          status: 'succeeded',
          error: null,
          requestId: null,
          items: payload.items,
          results: payload.results,
          sweep: payload.sweep,
          quota: payload.quota,
          computedAt: new Date().toISOString(),
        };
      })
      .addCase(runAllocation.rejected, (s, { payload, meta }) => {
        if (s.run.requestId !== meta.requestId) return;
        s.run.status = 'failed';
        s.run.error = payload?.message ?? 'Ошибка расчёта';
      })
      .addCase(fetchScenarios.pending, (s) => {
        s.scenarios.status = 'loading';
      })
      .addCase(fetchScenarios.fulfilled, (s, { payload }) => {
        s.scenarios.status = 'succeeded';
        s.scenarios.items = payload;
      })
      .addCase(fetchScenarios.rejected, (s, { payload }) => {
        s.scenarios.status = 'failed';
        s.scenarios.error = payload?.message ?? 'Ошибка';
      })
      .addCase(saveScenario.pending, (s) => {
        s.scenarios.saving = true;
      })
      .addCase(saveScenario.fulfilled, (s, { payload }) => {
        s.scenarios.saving = false;
        s.scenarios.items.unshift(payload);
      })
      .addCase(saveScenario.rejected, (s) => {
        s.scenarios.saving = false;
      })
      .addCase(deleteScenario.fulfilled, (s, { payload }) => {
        s.scenarios.items = s.scenarios.items.filter((x) => x.id !== payload);
      }),
  selectors: {
    selectAllocationParams: (s) => s.params,
    selectAllocationRun: (s) => s.run,
    selectScenarios: (s) => s.scenarios,
  },
});

export const { quotaShareChanged, objectiveChanged, strategySelected, scenariosInvalidated } = allocationSlice.actions;
export const { selectAllocationParams, selectAllocationRun, selectScenarios } = allocationSlice.selectors;
