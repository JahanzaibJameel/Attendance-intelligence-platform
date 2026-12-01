import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { QueryErrorState } from './QueryErrorState';

describe('QueryErrorState', () => {
  it('exposes the error and retries when requested', () => {
    const onRetry = vi.fn();
    render(<QueryErrorState error={new Error('Read failed')} onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Read failed');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('disables the retry action while a request is in flight', () => {
    render(<QueryErrorState error={new Error('Read failed')} onRetry={vi.fn()} isRetrying />);

    expect(screen.getByRole('button', { name: 'Retrying…' })).toBeDisabled();
  });
});
