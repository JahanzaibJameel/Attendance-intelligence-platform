import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import TopNavigation from '../components/layout/TopNavigation';
import { MinimalSidebar } from '../components/layout/MinimalSidebar';

const AppLayout: React.FC = () => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-surface-0 dark:bg-surface-950">
      {/* Fixed top navigation */}
      <TopNavigation onMenuClick={() => setIsMobileOpen(true)} />

      {/* Fixed sidebar (off-canvas overlay on mobile) */}
      <MinimalSidebar isMobileOpen={isMobileOpen} onClose={() => setIsMobileOpen(false)} />

      {/* Main content: offset for fixed header and fixed sidebar */}
      <main className="pt-16 lg:pl-16 xl:pl-64 min-h-screen transition-[padding] duration-300">
        <Outlet />
      </main>
    </div>
  );
};

export default AppLayout;
