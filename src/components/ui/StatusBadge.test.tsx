import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatusBadge } from './StatusBadge';

describe('StatusBadge', () => {
  it('renders status text with an accessible icon treatment', () => {
    render(<StatusBadge tone="danger">Critical</StatusBadge>);
    expect(screen.getByText('Critical')).toBeInTheDocument();
    expect(screen.queryByText('Critical')?.previousElementSibling).toBeTruthy();
  });

  it('can render text-only status badges', () => {
    render(<StatusBadge tone="neutral" icon="none">Dismissed</StatusBadge>);
    expect(screen.getByText('Dismissed')).toBeInTheDocument();
  });
});
