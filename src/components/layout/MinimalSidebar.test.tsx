import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MinimalSidebar } from './MinimalSidebar';
import { AppProvider } from '../../context/AppContext';
import { getNavigationForRole } from './navigation';

const renderDrawer = (isMobileOpen: boolean, onClose: () => void = () => {}, role: 'admin' | 'teacher' | 'student' | 'parent' = 'admin') => {
  localStorage.setItem('user', JSON.stringify({ name: 'Test User', email: 'test@example.com', role }));
  localStorage.setItem('isAuthenticated', 'true');
  return render(
    <AppProvider>
      <MemoryRouter>
        <MinimalSidebar isMobileOpen={isMobileOpen} onClose={onClose} />
      </MemoryRouter>
    </AppProvider>,
  );
};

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
      <AppProvider>
        <MemoryRouter>
          <MinimalSidebar isMobileOpen={false} onClose={onClose} />
        </MemoryRouter>
      </AppProvider>,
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

describe('MinimalSidebar — role-aware navigation', () => {
  it('shows the active demo identity and role in the sidebar footer', () => {
    renderDrawer(true, () => {}, 'teacher');
    expect(screen.getByText('Test User')).toBeInTheDocument();
    expect(screen.getByText('teacher')).toBeInTheDocument();
  });

  it('includes only admin navigation for the admin role', () => {
    const labels = getNavigationForRole('admin').map((item) => item.label);
    expect(labels).toContain('Users');
    expect(labels).toContain('Academics');
  });

  it('excludes admin-only modules and users for a teacher', () => {
    const labels = getNavigationForRole('teacher').map((item) => item.label);
    expect(labels).toContain('Attendance');
    expect(labels).not.toContain('Users');
    expect(labels).not.toContain('Academics');
  });

  it('exposes only personal and shared modules to a student', () => {
    const labels = getNavigationForRole('student').map((item) => item.label);
    expect(labels).toContain('Dashboard');
    expect(labels).toContain('Alerts');
    expect(labels).toContain('Profile');
    expect(labels).not.toContain('Attendance');
    expect(labels).not.toContain('Reports');
  });

  it('falls back to student-safe navigation for an unknown role', () => {
    const labels = getNavigationForRole(undefined).map((item) => item.label);
    expect(labels).not.toContain('Users');
    expect(labels).not.toContain('Attendance');
  });
});
