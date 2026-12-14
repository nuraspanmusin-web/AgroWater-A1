import { describe, expect, it, vi } from 'vitest';
import { ApiError, toErrorPayload } from './errors';
import { createHttpClient } from './httpClient';
import type { Transport } from './transport';

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

describe('httpClient', () => {
  it('injects bearer token, query params and JSON body via the transport', async () => {
    const transport = vi.fn<Transport>(async () => json({ ok: true }));
    const client = createHttpClient({ baseUrl: '/api', transport, getToken: () => 'T1' });
    await client.post('/items', { a: 1 }, { query: { page: 2, skip: undefined } });
    const req = transport.mock.calls[0]![0];
    expect(req.method).toBe('POST');
    expect(new URL(req.url).pathname).toBe('/api/items');
    expect(new URL(req.url).searchParams.get('page')).toBe('2');
    expect(new URL(req.url).searchParams.has('skip')).toBe(false);
    expect(req.headers.get('Authorization')).toBe('Bearer T1');
    expect(await req.json()).toEqual({ a: 1 });
  });

  it('maps non-2xx responses to ApiError and notifies on 401', async () => {
    const onUnauthorized = vi.fn();
    const client = createHttpClient({ baseUrl: '/api', transport: async () => json({ code: 'AUTH', message: 'no' }, 401), onUnauthorized });
    await expect(client.get('/me')).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it('returns undefined for 204', async () => {
    const client = createHttpClient({ baseUrl: '/api', transport: async () => new Response(null, { status: 204 }) });
    await expect(client.delete('/x')).resolves.toBeUndefined();
  });

  it('serializes errors for the store', () => {
    expect(toErrorPayload(new ApiError(500, 'X', 'boom'))).toEqual({ status: 500, code: 'X', message: 'boom' });
    expect(toErrorPayload(new Error('net')).code).toBe('NETWORK');
    expect(toErrorPayload('weird').code).toBe('UNKNOWN');
  });
});
