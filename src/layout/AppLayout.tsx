import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import TopNavigation from '../components/layout/TopNavigation';
import { MinimalSidebar } from '../components/layout/MinimalSidebar';
import { usePWA } from '../hooks/usePWA';

const AppLayout: React.FC = () => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const { isOnline } = usePWA();

  return (
    <div className="min-h-screen bg-surface-0 dark:bg-surface-950">
      {/* Skip to main content link */}
      <a
        href="#main-content"
        className="sr-only sm:focusVisible:block sm:focus-visible:ring-2 sm:focus-visible:ring-primary-500 sm:focus-visible:ring-offset-2"
      >
        Skip to main content
      </a>

      {/* Fixed top navigation */}
      <TopNavigation onMenuClick={() => setIsMobileOpen(true)} isMenuOpen={isMobileOpen} />

      {/* Fixed sidebar (off-canvas overlay on mobile) */}
      <MinimalSidebar isMobileOpen={isMobileOpen} onClose={() => setIsMobileOpen(false)} />

      {/* Main content: offset for fixed header and fixed sidebar */}
      <main className="pt-16 lg:pl-16 xl:pl-64 min-h-screen transition-[padding] duration-300" id="main-content">
        {!isOnline && (
          <div role="status" aria-live="polite" className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-sm font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
            You are offline. Demo changes stay local and are not synced.
          </div>
        )}
        <Outlet />
      </main>
    </div>
  );
};

export default AppLayout;
