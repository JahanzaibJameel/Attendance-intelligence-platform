import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from '../../context/AppContext';
import { ProtectedRoute } from './ProtectedRoute';

const seedSession = (role: string) => {
  localStorage.setItem('isAuthenticated', 'true');
  localStorage.setItem('user', JSON.stringify({ name: 'User', email: 'user@example.com', role }));
};

const renderDashboardShell = () =>
  render(
    <AppProvider>
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<div>Secret Dashboard</div>} />
          </Route>
          <Route path="/login" element={<div>Login Screen</div>} />
        </Routes>
      </MemoryRouter>
    </AppProvider>,
  );

const renderAdminShell = (initialPath: string) =>
  render(
    <AppProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route element={<ProtectedRoute requiredRole="admin" />}>
            <Route path="/admin" element={<div>Admin Area</div>} />
          </Route>
          <Route path="/login" element={<div>Login Screen</div>} />
        </Routes>
      </MemoryRouter>
    </AppProvider>,
  );

const renderAcademicShell = (initialPath: string) =>
  render(
    <AppProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route element={<ProtectedRoute allowedRoles={['admin', 'teacher']} />}>
            <Route path="/academic" element={<div>Academic Area</div>} />
          </Route>
          <Route path="/login" element={<div>Login Screen</div>} />
        </Routes>
      </MemoryRouter>
    </AppProvider>,
  );

describe('routing guards — navigation', () => {
  it('redirects unauthenticated visitors to /login', () => {
    renderDashboardShell();
    expect(screen.getByText('Login Screen')).toBeInTheDocument();
    expect(screen.queryByText('Secret Dashboard')).not.toBeInTheDocument();
  });

  it('lets an authenticated user reach a protected route', () => {
    seedSession('student');
    renderDashboardShell();
    expect(screen.getByText('Secret Dashboard')).toBeInTheDocument();
  });

  it('blocks a role-restricted route for the wrong role', () => {
    seedSession('student');
    renderAdminShell('/admin');
    expect(screen.getByText('Access Denied')).toBeInTheDocument();
    expect(screen.getByText(/does not protect data or enforce authorization/i)).toBeInTheDocument();
    expect(screen.queryByText('Admin Area')).not.toBeInTheDocument();
  });

  it('allows a role-restricted route for the matching role', () => {
    seedSession('admin');
    renderAdminShell('/admin');
    expect(screen.getByText('Admin Area')).toBeInTheDocument();
  });

  it('allows either role in an allowedRoles route', () => {
    seedSession('teacher');
    renderAcademicShell('/academic');
    expect(screen.getByText('Academic Area')).toBeInTheDocument();
  });

  it('blocks a student from an allowedRoles route', () => {
    seedSession('student');
    renderAcademicShell('/academic');
    expect(screen.getByText('Access Denied')).toBeInTheDocument();
  });
});
