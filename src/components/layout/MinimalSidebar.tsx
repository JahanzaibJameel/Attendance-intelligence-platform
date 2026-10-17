import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  BarChart3, 
  Users, 
  GraduationCap, 
  Bell, 
  FileText, 
  Settings,
  CalendarCheck,
  UserCog,
  Inbox,
  BookOpen,
  CalendarClock,
  CalendarRange,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-react';

interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
  badge?: number;
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck, path: '/attendance' },
  { id: 'students', label: 'Students', icon: Users, path: '/students' },
  { id: 'teachers', label: 'Teachers', icon: UserCog, path: '/teachers' },
  { id: 'classes', label: 'Classes', icon: GraduationCap, path: '/classes' },
  { id: 'subjects', label: 'Subjects', icon: BookOpen, path: '/subjects' },
  { id: 'timetable', label: 'Timetable', icon: CalendarClock, path: '/timetable' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, path: '/analytics' },
  { id: 'alerts', label: 'Alerts', icon: Bell, path: '/alerts', badge: 3 },
  { id: 'reports', label: 'Reports', icon: FileText, path: '/reports' },
  { id: 'notifications', label: 'Notifications', icon: Inbox, path: '/notifications' },
  { id: 'users', label: 'Users', icon: ShieldCheck, path: '/users' },
  { id: 'academics', label: 'Academics', icon: CalendarRange, path: '/academics' },
  { id: 'settings', label: 'Settings', icon: Settings, path: '/settings' },
];

interface MinimalSidebarProps {
  isMobileOpen?: boolean;
  onClose?: () => void;
}

export const MinimalSidebar: React.FC<MinimalSidebarProps> = ({ isMobileOpen = false, onClose }) => {
  const location = useLocation();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const asideRef = useRef<HTMLElement | null>(null);

  // Keep the latest onClose without making it an effect dependency (parent passes a new closure each render).
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Accessibility: while the mobile drawer is open, trap focus, support Escape to close,
  // and restore focus to the invoking element when it closes.
  useEffect(() => {
    if (!isMobileOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const container = asideRef.current;

    const getFocusable = (): HTMLElement[] => {
      if (!container) return [];
      return Array.from(
        container.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), select:not([disabled]), input:not([disabled])'),
      ).filter((el) => el.tabIndex !== -1);
    };

    const first = getFocusable()[0];
    (first ?? container)?.focus?.();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current?.();
        return;
      }
      if (e.key === 'Tab') {
        const items = getFocusable();
        if (items.length === 0) return;
        const firstItem = items[0];
        const lastItem = items[items.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey && (active === firstItem || !container?.contains(active))) {
          e.preventDefault();
          lastItem.focus();
        } else if (!e.shiftKey && (active === lastItem || !container?.contains(active))) {
          e.preventDefault();
          firstItem.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [isMobileOpen]);

  const isActivePath = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  useEffect(() => {
    const handleResize = () => {
      // Below lg the sidebar is an off-canvas overlay; between lg and xl keep it collapsed;
      // at xl and above keep it expanded. This matches the main content's lg:pl-16 xl:pl-64 offset.
      if (window.innerWidth >= 1024 && window.innerWidth < 1280) {
        setIsCollapsed(true);
      } else if (window.innerWidth >= 1280) {
        setIsCollapsed(false);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Mobile drawer is always expanded when opened; desktop follows collapse/hover state
  const isExpanded = isMobileOpen ? true : (!isCollapsed || isHovered);
  const sidebarWidth = isExpanded ? 'w-64' : 'w-16';

  return (
    <>
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-black/50 backdrop-blur-sm"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <nav
        ref={asideRef}
        className={
          'fixed left-0 top-16 z-40 h-[calc(100vh-4rem)] transition-all duration-300 ease-in-out ' +
          'bg-surface-50 dark:bg-surface-900 border-r border-gray-200 dark:border-gray-800 ' +
          sidebarWidth +
          (isMobileOpen ? ' translate-x-0' : ' -translate-x-full lg:translate-x-0')
        }
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        aria-label="Main navigation"
      >
        {/* Desktop collapse toggle */}
        <button
          className={
            'absolute -right-3 top-4 w-6 h-6 rounded-full bg-surface-100 dark:bg-surface-800 ' +
            'border border-gray-200 dark:border-gray-700 flex items-center justify-center ' +
            'hover:bg-surface-200 dark:hover:bg-surface-700 transition-all duration-200 ' +
            'shadow-md lg:block hidden ' + (isCollapsed ? ' rotate-180' : '')
          }
          onClick={() => setIsCollapsed(!isCollapsed)}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!isCollapsed}
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4 text-gray-600 dark:text-gray-400" />
          ) : (
            <ChevronLeft className="w-4 h-4 text-gray-600 dark:text-gray-400" />
          )}
        </button>

        {/* Mobile close button */}
        {isMobileOpen && (
          <button
            className="absolute -right-3 top-4 w-7 h-7 rounded-full bg-surface-100 dark:bg-surface-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center hover:bg-surface-200 dark:hover:bg-surface-700 transition-colors shadow-md lg:hidden"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4 text-gray-600 dark:text-gray-400" />
          </button>
        )}

        <div className="h-full flex flex-col overflow-hidden">
          <div className="flex-1 p-3 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = isActivePath(item.path);

              return (
                <NavLink
                  key={item.id}
                  to={item.path}
                  onClick={() => window.innerWidth < 1024 && onClose && onClose()}
                  className={
                    'relative flex items-center gap-3 w-full rounded-xl transition-all duration-200 py-3 ' +
                    (isExpanded ? 'px-4' : 'px-3 justify-center') + ' ' +
                    (isActive
                      ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800')
                  }
                  title={isExpanded ? undefined : item.label}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {isActive && isExpanded && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-primary-500 rounded-r-full" />
                  )}

                  <span className="flex-shrink-0 w-5 h-5 flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>

                  {isExpanded && (
                    <>
                      <span className="font-medium text-sm truncate">{item.label}</span>
                      {item.badge && (
                        <span className="ml-auto w-5 h-5 bg-danger-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}

                  {!isExpanded && item.badge && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-danger-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>

          {isExpanded && (
            <div className="p-3 border-t border-gray-200 dark:border-gray-800">
              <div className="flex items-center gap-3 px-2">
                <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-xs font-bold">AI</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">Admin User</p>
                  <p className="text-xs text-gray-600 dark:text-gray-400 truncate">Administrator</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </nav>
    </>
  );
};

export default MinimalSidebar;
