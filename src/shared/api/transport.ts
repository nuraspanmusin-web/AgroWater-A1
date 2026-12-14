/**
 * Transport abstraction (Strategy / Adapter pattern).
 * The HTTP client depends on this interface, not on `fetch` directly, so the
 * network layer can be swapped without touching any feature code:
 *   - fetchTransport      — real network (or Service-Worker-intercepted mocks via MSW);
 *   - in-memory transport — resolves requests against MSW handlers in-process
 *                           (tests, sandboxed demo environments without Service Workers).
 */
export type Transport = (request: Request) => Promise<Response>;

export const fetchTransport: Transport = (request) => fetch(request);
