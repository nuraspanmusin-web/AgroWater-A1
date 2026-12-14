import { ApiError } from './errors';
import type { Transport } from './transport';

export type Query = Record<string, string | number | boolean | undefined>;

export interface RequestOptions {
  query?: Query;
  body?: unknown;
  signal?: AbortSignal;
}

export interface HttpClientConfig {
  baseUrl: string;
  transport: Transport;
  /** Token provider — injected so the client does not depend on the auth store */
  getToken?: () => string | null;
  /** Called on 401 so the app layer can end the session */
  onUnauthorized?: () => void;
  timeoutMs?: number;
}

export interface HttpClient {
  get<T>(path: string, options?: RequestOptions): Promise<T>;
  post<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T>;
  patch<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T>;
  delete<T = void>(path: string, options?: RequestOptions): Promise<T>;
}

export function createHttpClient(config: HttpClientConfig): HttpClient {
  const { baseUrl, transport, getToken, onUnauthorized, timeoutMs = 10_000 } = config;

  async function request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
    const url = new URL(baseUrl.replace(/\/$/, '') + path, globalThis.location?.origin ?? 'http://localhost');
    Object.entries(options.query ?? {}).forEach(([k, v]) => v !== undefined && url.searchParams.set(k, String(v)));

    const headers = new Headers({ Accept: 'application/json' });
    const token = getToken?.();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (options.body !== undefined) headers.set('Content-Type', 'application/json');

    const signals = [AbortSignal.timeout(timeoutMs), options.signal].filter(Boolean) as AbortSignal[];
    const response = await transport(
      new Request(url, {
        method,
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: signals.length > 1 ? AbortSignal.any(signals) : signals[0],
      }),
    );

    if (response.status === 401) onUnauthorized?.();
    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { code?: string; message?: string };
      throw new ApiError(response.status, data.code ?? `HTTP_${response.status}`, data.message ?? response.statusText);
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  return {
    get: (path, options) => request('GET', path, options),
    post: (path, body, options) => request('POST', path, { ...options, body }),
    patch: (path, body, options) => request('PATCH', path, { ...options, body }),
    delete: (path, options) => request('DELETE', path, options),
  };
}
