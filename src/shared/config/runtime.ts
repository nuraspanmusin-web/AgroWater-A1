/** Runtime facts determined at bootstrap (read-only for the rest of the app). */
export type TransportMode = 'msw-service-worker' | 'in-memory' | 'network';

export const runtime = {
  transport: 'network' as TransportMode,
  apiBaseUrl: '/api',
  startedAt: new Date().toISOString(),
};

export const TRANSPORT_LABELS: Record<TransportMode, string> = {
  'msw-service-worker': 'MSW · Service Worker (запросы видны во вкладке Network)',
  'in-memory': 'MSW handlers · in-memory транспорт (без Service Worker)',
  network: 'Реальная сеть (REST API)',
};
