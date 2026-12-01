import { useEffect, useState } from 'react';
import { BrowserRouter as Router } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { toast, Toaster } from 'sonner';

// Layout Components
import AppRoutes from './routing/AppRoutes';

// Components
import { ErrorBoundary as AppErrorBoundary } from './components/error/ErrorBoundary';

// Providers
import { AppProvider } from './context/AppContext';
import { ThemeProvider } from './context/ThemeContext';
import { ResponsiveProvider } from './components/responsive/ResponsiveProvider';
import { PWAProvider } from './utils/pwa';
import { GamificationProvider } from './components/gamification/GamificationContext';
import { AnalyticsProvider } from './components/analytics/AdvancedAnalytics';
import { BulkActionsProvider } from './components/bulk/BulkActionsContext';
import { DEMO_PERSISTENCE_ERROR_EVENT, type DemoPersistenceErrorEvent } from './services/storage/persistenceErrors';
import { initializeDemoData } from './services/storage/initializeDemoData';
import { demoQueryKeys } from './hooks/useDemoData';

// Create optimized QueryClient with production-ready configuration
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        // Don't retry on 4xx errors
        if (error && 'status' in error && typeof error.status === 'number') {
          if (error.status >= 400 && error.status < 500) return false;
        }
        return failureCount < 3;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      staleTime: 5 * 60 * 1000, // 5 minutes
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 0,
    },
  },
});

// Error boundary fallback
const ErrorFallback = ({ error, resetErrorBoundary }: { 
  error: Error; 
  resetErrorBoundary: () => void 
}) => (
  <div className="min-h-screen flex items-center justify-center p-4">
    <div className="text-center max-w-md">
      <div className="w-16 h-16 bg-danger-100 dark:bg-danger-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
        <svg className="w-8 h-8 text-danger-600 dark:text-danger-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
        </svg>
      </div>
      <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
        Something went wrong
      </h2>
      <p className="text-gray-600 dark:text-gray-400 mb-6">
        {error.message || 'An unexpected error occurred while loading this page.'}
      </p>
      <button
        onClick={resetErrorBoundary}
        className="px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors"
      >
        Try again
      </button>
    </div>
  </div>
);

interface AppProps {
  initialPersistenceError?: string | null;
}

function App({ initialPersistenceError = null }: AppProps) {
  const [storageError, setStorageError] = useState(initialPersistenceError);
  const [retryingStorage, setRetryingStorage] = useState(false);

  useEffect(() => {
    const handlePersistenceError = (event: Event) => {
      toast.error('Demo changes may not persist', { description: (event as DemoPersistenceErrorEvent).detail.message });
    };

    window.addEventListener(DEMO_PERSISTENCE_ERROR_EVENT, handlePersistenceError);
    return () => window.removeEventListener(DEMO_PERSISTENCE_ERROR_EVENT, handlePersistenceError);
  }, []);

  const retryStorageInitialization = async () => {
    setRetryingStorage(true);
    try {
      const error = await initializeDemoData();
      if (error) {
        setStorageError(error);
        toast.error('Browser storage is still unavailable', { description: error });
        return;
      }

      setStorageError(null);
      await queryClient.invalidateQueries({ queryKey: demoQueryKeys.all });
      toast.success('Browser storage is ready');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not retry browser storage setup.';
      setStorageError(message);
      toast.error('Could not restore browser storage', { description: message });
    } finally {
      setRetryingStorage(false);
    }
  };

  return (
    <AppErrorBoundary FallbackComponent={ErrorFallback}>
      <QueryClientProvider client={queryClient}>
        <AppProvider>
          <ResponsiveProvider>
            <PWAProvider>
              <ThemeProvider>
                <GamificationProvider userId="current-user">
                  <AnalyticsProvider>
                    <BulkActionsProvider>
                      <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                        <AppRoutes />
                      </Router>
                      {storageError && (
                        <aside role="alert" className="fixed inset-x-0 top-16 z-[60] border-b border-warning-300 bg-warning-50 px-4 py-3 text-warning-900 shadow-md dark:border-warning-800 dark:bg-warning-950 dark:text-warning-100 sm:px-6">
                          <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                              <p className="text-sm font-semibold">Saved demo data could not be loaded.</p>
                              <p className="mt-1 text-sm">You can continue with temporary in-memory data. Changes may not survive a reload. {storageError}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void retryStorageInitialization()}
                              disabled={retryingStorage}
                              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-warning-500 px-3 py-2 text-sm font-medium hover:bg-warning-100 disabled:cursor-wait disabled:opacity-60 dark:border-warning-700 dark:hover:bg-warning-900/50"
                            >
                              {retryingStorage && <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
                              {retryingStorage ? 'Retrying storage…' : 'Retry storage'}
                            </button>
                          </div>
                        </aside>
                      )}

                      {/* Global Toast Notifications */}
                      <Toaster 
                        position="top-right"
                        expand={false}
                        richColors
                        closeButton
                        toastOptions={{
                          style: {
                            background: 'var(--bg-primary)',
                            color: 'var(--text-primary)',
                            border: '1px solid var(--border-primary)',
                          },
                        }}
                      />
                    </BulkActionsProvider>
                  </AnalyticsProvider>
                </GamificationProvider>
              </ThemeProvider>
            </PWAProvider>
          </ResponsiveProvider>
        </AppProvider>
      </QueryClientProvider>
    </AppErrorBoundary>
  );
}

export default App;
