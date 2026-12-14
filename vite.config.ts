/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// https://vite.dev/config/
export default defineConfig({
  // Relative base so the production build works from any sub-path (GitHub Pages, static hosting).
  base: './',
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    // Charts (Recharts/d3) and mocks (MSW) are isolated vendor chunks loaded in parallel and cached long-term.
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // Vendor split: framework code is cached independently of application code.
        manualChunks(id: string) {
          if (id.includes('node_modules')) {
            if (id.includes('recharts') || id.includes('d3-')) return 'vendor-charts';
            if (id.includes('react-router')) return 'vendor-router';
            if (id.includes('@reduxjs') || id.includes('react-redux') || id.includes('redux')) return 'vendor-state';
            if (id.includes('msw') || id.includes('@mswjs')) return 'vendor-mocks';
            if (id.includes('react')) return 'vendor-react';
          }
          return undefined;
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'json-summary'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/main.tsx', 'src/**/index.ts', 'src/vite-env.d.ts'],
    },
  },
});
