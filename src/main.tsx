import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App } from './App';
import { AuthProvider } from './lib/session';
import { ToastProvider } from './lib/toast';
import { WishlistProvider } from './lib/wishlist';
import { ErrorBoundary } from './components/ErrorBoundary';
import { tryReloadForUpdatedBuild } from './lib/lazyRoute';
import './index.css';

window.addEventListener('vite:preloadError', (event) => {
  if (tryReloadForUpdatedBuild()) {
    event.preventDefault();
  }
});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      staleTime: 20_000,
    },
  },
});

const root = document.getElementById('root');
if (!root) throw new Error('Root element not found');

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <WishlistProvider>
              <ErrorBoundary>
                <App />
              </ErrorBoundary>
            </WishlistProvider>
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
