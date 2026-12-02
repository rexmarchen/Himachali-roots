import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

// NODE_ENV is forced to production by scripts/build-web.mjs. Vite would
// otherwise read NODE_ENV=development from a local `.env` and emit React's
// development bundle even during a production build.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      '@shared': path.resolve(import.meta.dirname, 'shared'),
    },
  },
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
      '/sitemap.xml': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
      '/robots.txt': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
      '/feeds': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
      '/rss.xml': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    // Emit manifest so SSR can preload route chunks and primary Latin fonts.
    manifest: true,
    // Do not publish source maps in the production bundle.
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('/node_modules/react/') ||
            id.includes('/node_modules/react-dom/') ||
            id.includes('/node_modules/scheduler/') ||
            id.includes('/node_modules/react-router') ||
            id.includes('/node_modules/@remix-run/') ||
            id.includes('\\node_modules\\react\\') ||
            id.includes('\\node_modules\\react-dom\\') ||
            id.includes('\\node_modules\\scheduler\\') ||
            id.includes('\\node_modules\\react-router') ||
            id.includes('\\node_modules\\@remix-run\\')
          ) {
            return 'vendor-react';
          }
          if (id.includes('@tanstack/react-query') || id.includes('@tanstack\\react-query')) {
            return 'vendor-query';
          }
        },
      },
    },
  },
});

