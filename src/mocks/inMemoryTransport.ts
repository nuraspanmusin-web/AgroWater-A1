import { getResponse, type RequestHandler } from 'msw';
import type { Transport } from '@/shared/api';
import { handlers } from './handlers';

/** Resolves requests against MSW handlers in-process (no Service Worker / network needed). */
export function createInMemoryTransport(list: RequestHandler[] = handlers as RequestHandler[]): Transport {
  return async (request) => {
    const response = await getResponse(list, request);
    return response ?? new Response(JSON.stringify({ code: 'NOT_FOUND', message: `No mock for ${request.method} ${request.url}` }), { status: 404 });
  };
}
