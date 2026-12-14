import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { createAppStore } from '@/app/createAppStore';
import { createInMemoryTransport } from '@/mocks';
import { fetchTransport, type Transport } from '@/shared/api';
import { runtime } from '@/shared/config/runtime';
import '@/shared/styles/tokens.css';
import '@/shared/styles/base.css';
import '@/shared/styles/components.css';
import '@/shared/styles/layout.css';

/**
 * Picks the network adapter at startup:
 *  1. MSW Service Worker — requests go through the real Fetch API and are visible in DevTools;
 *  2. fallback — the same MSW handlers resolved in-process (sandboxed iframes, file://, old browsers).
 */
async function selectTransport(): Promise<Transport> {
  try {
    if (!('serviceWorker' in navigator) || !window.isSecureContext) throw new Error('Service Worker unavailable');
    const { worker } = await import('@/mocks/browser');
    await Promise.race([
      worker.start({ onUnhandledFrame: 'bypass', quiet: true, serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` } }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('MSW start timeout')), 4000)),
    ]);
    runtime.transport = 'msw-service-worker';
    return fetchTransport;
  } catch (e) {
    console.info('[AgroWater] Service Worker mocks unavailable, using in-memory transport:', (e as Error).message);
    runtime.transport = 'in-memory';
    return createInMemoryTransport();
  }
}

selectTransport().then((transport) => {
  const store = createAppStore(transport);
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App store={store} />
    </StrictMode>,
  );
});
