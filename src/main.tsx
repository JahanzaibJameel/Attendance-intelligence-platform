import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'

// Import design tokens (must be first)
import './styles/design-tokens.css'
import './styles/index.css'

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

// Initialize theme before app renders
initializeTheme()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
