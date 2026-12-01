import React from 'react';
import { RefreshCw } from 'lucide-react';

interface QueryErrorStateProps {
  error: Error;
  onRetry: () => void;
  isRetrying?: boolean;
  className?: string;
}

export const QueryErrorState: React.FC<QueryErrorStateProps> = ({
  error,
  onRetry,
  isRetrying = false,
  className = '',
}) => (
  <div
    role="alert"
    className={`flex flex-col gap-3 rounded-lg border border-danger-200 bg-danger-50 p-4 text-sm text-danger-700 dark:border-danger-900 dark:bg-danger-900/20 dark:text-danger-300 sm:flex-row sm:items-center sm:justify-between ${className}`}
  >
    <p>{error.message || 'Could not load this data.'}</p>
    <button
      type="button"
      onClick={onRetry}
      disabled={isRetrying}
      className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-lg border border-danger-300 px-3 py-2 font-medium hover:bg-danger-100 disabled:cursor-wait disabled:opacity-60 dark:border-danger-800 dark:hover:bg-danger-900/40 sm:self-auto"
    >
      <RefreshCw className={`h-4 w-4 ${isRetrying ? 'animate-spin' : ''}`} aria-hidden="true" />
      {isRetrying ? 'Retrying…' : 'Try again'}
    </button>
  </div>
);
