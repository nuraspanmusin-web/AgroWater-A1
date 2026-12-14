import type { HttpClient, IrrigationTask, TaskInput } from '@/shared/api';

export function createTasksApi(http: HttpClient) {
  return {
    list: (signal?: AbortSignal) => http.get<IrrigationTask[]>('/tasks', { signal }),
    create: (input: TaskInput) => http.post<IrrigationTask>('/tasks', input),
    update: (id: string, patch: Partial<TaskInput>) => http.patch<IrrigationTask>(`/tasks/${id}`, patch),
    remove: (id: string) => http.delete(`/tasks/${id}`),
  };
}

export type TasksApi = ReturnType<typeof createTasksApi>;
