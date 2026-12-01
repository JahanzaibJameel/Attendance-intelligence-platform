import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'

// Import design tokens (must be first)
import './styles/design-tokens.css'
import './styles/index.css'
import { initializeDemoData } from './services/storage/initializeDemoData'

// Initialize theme before rendering
const initializeTheme = () => {
  const html = document.documentElement;
  
  // Add theme-loaded class for transitions
  html.classList.add('theme-loaded');
  
  // Set initial theme based on localStorage or system preference
  const savedTheme = localStorage.getItem('theme');
  const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

  // Resolve the effective theme up-front to avoid a wrong-theme flash on load
  const useDark = savedTheme === 'dark' || (!savedTheme && systemPrefersDark) || savedTheme === 'system' && systemPrefersDark;
  html.classList.add(useDark ? 'dark' : 'light');
  html.classList.remove(useDark ? 'light' : 'dark');
}

const bootstrap = async (): Promise<void> => {
  initializeTheme();
  const rootElement = document.getElementById('root');
  if (!rootElement) throw new Error('The application root element was not found.');

  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <div role="status" aria-live="polite" className="flex min-h-screen items-center justify-center bg-gray-50 p-6 text-gray-700 dark:bg-gray-950 dark:text-gray-300">
      <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-5 py-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <span aria-hidden="true" className="h-5 w-5 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
        <span>Preparing browser-local demo data…</span>
      </div>
    </div>,
  );

  const persistenceError = await initializeDemoData();
  if (persistenceError) {
    console.error('Demo data persistence is unavailable; starting with in-memory seed data.', persistenceError);
  }

  root.render(
    <React.StrictMode>
      <App initialPersistenceError={persistenceError} />
    </React.StrictMode>,
  );
};

void bootstrap();
