import { createAsyncThunk, createEntityAdapter, createSelector, createSlice } from '@reduxjs/toolkit';
import { toErrorPayload, type ApiErrorPayload, type IrrigationTask, type TaskInput, type TaskStatus } from '@/shared/api';
import type { RequestStatus } from '@/shared/lib';
import type { TasksApi } from '../api/tasksApi';

const adapter = createEntityAdapter<IrrigationTask>({ sortComparer: (a, b) => a.dueDate.localeCompare(b.dueDate) });

export interface TasksState extends ReturnType<typeof adapter.getInitialState> {
  status: RequestStatus;
  error: string | null;
  saving: boolean;
  saveError: string | null;
  /** previous status of tasks moved optimistically, for rollback */
  pendingMoves: Record<string, TaskStatus>;
}

export interface TasksDeps {
  tasksApi: TasksApi;
}

type TasksRoot = { tasks: TasksState };
const createTasksThunk = createAsyncThunk.withTypes<{ state: TasksRoot; extra: TasksDeps; rejectValue: ApiErrorPayload }>();

export const fetchTasks = createTasksThunk(
  'tasks/fetchAll',
  async (_: { force?: boolean } | void, { extra, signal, rejectWithValue }) => {
    try {
      return await extra.tasksApi.list(signal);
    } catch (e) {
      return rejectWithValue(toErrorPayload(e));
    }
  },
  { condition: (arg, { getState }) => getState().tasks.status !== 'loading' && (!!arg?.force || getState().tasks.status !== 'succeeded') },
);

export const createTask = createTasksThunk('tasks/create', async (input: TaskInput, { extra, rejectWithValue }) => {
  try {
    return await extra.tasksApi.create(input);
  } catch (e) {
    return rejectWithValue(toErrorPayload(e));
  }
});

/** Optimistic status change (Kanban drag & drop must feel instant). */
export const moveTask = createTasksThunk('tasks/move', async ({ id, status }: { id: string; status: TaskStatus }, { extra, rejectWithValue }) => {
  try {
    return await extra.tasksApi.update(id, { status });
  } catch (e) {
    return rejectWithValue(toErrorPayload(e));
  }
});

export const deleteTask = createTasksThunk('tasks/delete', async (id: string, { extra, rejectWithValue }) => {
  try {
    await extra.tasksApi.remove(id);
    return id;
  } catch (e) {
    return rejectWithValue(toErrorPayload(e));
  }
});

export const tasksSlice = createSlice({
  name: 'tasks',
  initialState: adapter.getInitialState({ status: 'idle', error: null, saving: false, saveError: null, pendingMoves: {} }) as TasksState,
  reducers: {
    tasksInvalidated: (state) => {
      state.status = 'idle';
    },
    saveErrorCleared: (state) => {
      state.saveError = null;
    },
  },
  extraReducers: (b) =>
    b
      .addCase(fetchTasks.pending, (s) => {
        s.status = 'loading';
        s.error = null;
      })
      .addCase(fetchTasks.fulfilled, (s, { payload }) => {
        s.status = 'succeeded';
        adapter.setAll(s, payload);
      })
      .addCase(fetchTasks.rejected, (s, { payload, meta }) => {
        if (meta.aborted) {
          s.status = 'idle';
          return;
        }
        s.status = 'failed';
        s.error = payload?.message ?? 'Ошибка загрузки задач';
      })
      .addCase(createTask.pending, (s) => {
        s.saving = true;
        s.saveError = null;
      })
      .addCase(createTask.fulfilled, (s, { payload }) => {
        s.saving = false;
        adapter.addOne(s, payload);
      })
      .addCase(createTask.rejected, (s, { payload }) => {
        s.saving = false;
        s.saveError = payload?.message ?? 'Не удалось создать задачу';
      })
      .addCase(moveTask.pending, (s, { meta }) => {
        const task = s.entities[meta.arg.id];
        if (!task) return;
        s.pendingMoves[meta.arg.id] = task.status;
        task.status = meta.arg.status;
      })
      .addCase(moveTask.fulfilled, (s, { payload }) => {
        delete s.pendingMoves[payload.id];
        adapter.upsertOne(s, payload);
      })
      .addCase(moveTask.rejected, (s, { meta }) => {
        const prev = s.pendingMoves[meta.arg.id];
        const task = s.entities[meta.arg.id];
        if (task && prev) task.status = prev; // rollback
        delete s.pendingMoves[meta.arg.id];
      })
      .addCase(deleteTask.fulfilled, (s, { payload }) => {
        adapter.removeOne(s, payload);
      }),
});

export const { tasksInvalidated, saveErrorCleared } = tasksSlice.actions;

const selectors = adapter.getSelectors<TasksRoot>((s) => s.tasks);
export const selectAllTasks = selectors.selectAll;
export const selectTasksMeta = (s: TasksRoot) => ({ status: s.tasks.status, error: s.tasks.error });
export const selectTaskSaving = (s: TasksRoot) => ({ saving: s.tasks.saving, error: s.tasks.saveError });

export const selectTasksByStatus = createSelector([selectAllTasks], (tasks) => ({
  planned: tasks.filter((t) => t.status === 'planned'),
  inProgress: tasks.filter((t) => t.status === 'inProgress'),
  done: tasks.filter((t) => t.status === 'done'),
}));
