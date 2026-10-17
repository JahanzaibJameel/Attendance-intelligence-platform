import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppProvider } from '../../context/AppContext';
import LoginPage from './LoginPage';

const renderLogin = () =>
  render(
    <AppProvider>
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    </AppProvider>,
  );

describe('LoginPage — accessible form markup', () => {
  it('associates labels with the email and password inputs', () => {
    renderLogin();
    expect(screen.getByLabelText('Email Address')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
  });

  it('gives every interactive control an accessible name', () => {
    renderLogin();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /show password/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /forgot password/i })).toBeInTheDocument();
  });
});
