/** Serializable error shape stored in Redux (Error instances are not serializable). */
export interface ApiErrorPayload {
  status: number;
  code: string;
  message: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function toErrorPayload(error: unknown): ApiErrorPayload {
  if (error instanceof ApiError) return { status: error.status, code: error.code, message: error.message };
  if (error instanceof DOMException && error.name === 'AbortError') return { status: 0, code: 'ABORTED', message: 'Запрос отменён' };
  if (error instanceof DOMException && error.name === 'TimeoutError') return { status: 0, code: 'TIMEOUT', message: 'Сервер не ответил вовремя' };
  if (error instanceof Error) return { status: 0, code: 'NETWORK', message: error.message || 'Сетевая ошибка' };
  return { status: 0, code: 'UNKNOWN', message: 'Неизвестная ошибка' };
}
