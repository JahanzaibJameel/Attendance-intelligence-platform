import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { demoQueryKeys, useDemoDataMutation } from './useDemoData';

const createWrapper = (queryClient: QueryClient) => ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

describe('useDemoDataMutation', () => {
  it('invalidates configured query keys after a successful operation', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(
      () => useDemoDataMutation(async (value: string) => value, [demoQueryKeys.students]),
      { wrapper: createWrapper(queryClient) },
    );

    await result.current.mutateAsync('saved');

    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: demoQueryKeys.students }));
    expect(invalidate).toHaveBeenCalledTimes(1);
    queryClient.clear();
  });

  it('does not invalidate cache when the service reports a failed operation', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(
      () => useDemoDataMutation(async () => ({ ok: false, error: 'Rejected' }), [demoQueryKeys.students]),
      { wrapper: createWrapper(queryClient) },
    );

    await result.current.mutateAsync(undefined);

    expect(invalidate).not.toHaveBeenCalled();
    queryClient.clear();
  });
});
