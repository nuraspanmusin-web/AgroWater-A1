import type { HttpClient, Scenario } from '@/shared/api';

export type ScenarioInput = Omit<Scenario, 'id' | 'createdAt' | 'author'>;

export function createScenariosApi(http: HttpClient) {
  return {
    list: (signal?: AbortSignal) => http.get<Scenario[]>('/scenarios', { signal }),
    save: (input: ScenarioInput) => http.post<Scenario>('/scenarios', input),
    remove: (id: string) => http.delete(`/scenarios/${id}`),
  };
}

export type ScenariosApi = ReturnType<typeof createScenariosApi>;
