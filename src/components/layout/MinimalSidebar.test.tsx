import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MinimalSidebar } from './MinimalSidebar';

const renderDrawer = (isMobileOpen: boolean, onClose: () => void = () => {}) =>
  render(
    <MemoryRouter>
      <MinimalSidebar isMobileOpen={isMobileOpen} onClose={onClose} />
    </MemoryRouter>,
  );

const FOCUSABLE = 'a[href], button:not([disabled]), select:not([disabled]), input:not([disabled])';

describe('MinimalSidebar — mobile drawer keyboard accessibility', () => {
  it('moves focus into the drawer, closes on Escape, and restores focus on close', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    expect(document.activeElement).toBe(opener);

    const onClose = vi.fn();
    const { rerender } = renderDrawer(true, onClose);

    // Focus is moved into the drawer on open
    const aside = screen.getByRole('navigation', { name: 'Main navigation' });
    expect(aside).toContainElement(document.activeElement as HTMLElement);

    // Escape requests close
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    // Closing restores focus to the invoking element
    rerender(
      <MemoryRouter>
        <MinimalSidebar isMobileOpen={false} onClose={onClose} />
      </MemoryRouter>,
    );
    expect(document.activeElement).toBe(opener);

    opener.remove();
  });

  it('traps Tab focus within the drawer (wraps from last to first)', () => {
    const onClose = vi.fn();
    const { container } = renderDrawer(true, onClose);

    const items = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (el) => el.tabIndex !== -1,
    );
    expect(items.length).toBeGreaterThan(1);

    const first = items[0];
    const last = items[items.length - 1];

    last.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(first);
  });

  it('does not handle Escape while the drawer is closed', () => {
    const onClose = vi.fn();
    renderDrawer(false, onClose);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
  });
});
