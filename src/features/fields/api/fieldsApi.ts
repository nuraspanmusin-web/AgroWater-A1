import type { Field } from '@/domain/hydrology';
import type { FieldInput, HttpClient } from '@/shared/api';

export function createFieldsApi(http: HttpClient) {
  return {
    list: (signal?: AbortSignal) => http.get<Field[]>('/fields', { signal }),
    create: (input: FieldInput) => http.post<Field>('/fields', input),
    update: (id: string, patch: Partial<FieldInput>) => http.patch<Field>(`/fields/${id}`, patch),
    remove: (id: string) => http.delete(`/fields/${id}`),
  };
}

export type FieldsApi = ReturnType<typeof createFieldsApi>;
