import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from '../../context/ThemeContext';
import { ThemeToggle } from './ThemeToggle';

const renderToggle = () =>
  render(
    <ThemeProvider>
      <ThemeToggle />
    </ThemeProvider>,
  );

describe('ThemeToggle — theme switching behavior', () => {
  it('reflects the current theme (system by default) in its accessible label', () => {
    renderToggle();
    // With empty localStorage the provider defaults to "system".
    expect(screen.getByRole('button', { name: /Current theme: system/i })).toBeInTheDocument();
  });

  it('cycles the theme and persists it as a document class and localStorage value', async () => {
    const user = userEvent.setup();
    renderToggle();

    const button = screen.getByRole('button', { name: /Theme toggle/i });

    // system -> light -> dark (two clicks)
    await user.click(button);
    await user.click(button);

    expect(screen.getByRole('button', { name: /Current theme: dark/i })).toBeInTheDocument();
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.classList.contains('light')).toBe(false);
  });

  it('restores a persisted theme from localStorage on mount', () => {
    localStorage.setItem('theme', 'dark');
    renderToggle();
    // The provider should apply the stored theme (dark) before any interaction.
    expect(screen.getByRole('button', { name: /Current theme: dark/i })).toBeInTheDocument();
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});
