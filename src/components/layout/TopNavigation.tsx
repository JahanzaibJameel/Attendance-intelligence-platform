import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Search, Bell, Settings, User, LogOut, Menu } from 'lucide-react';
import { ThemeToggle } from '../ui/ThemeToggle';
import { useApp } from '../../hooks/useApp';
import { demoData } from '../../services/demoData';
import type { Notification } from '../../types';
import { toast } from 'sonner';
import { demoQueryKeys, useDemoDataMutation, useDemoDataQuery } from '../../hooks/useDemoData';

interface TopNavigationProps {
  onMenuClick?: () => void;
  isMenuOpen?: boolean;
}

const TopNavigation: React.FC<TopNavigationProps> = ({ onMenuClick, isMenuOpen = false }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, logout } = useApp();
  const notificationsQuery = useDemoDataQuery(demoQueryKeys.notifications, () => demoData.listNotifications());
  const notifications = notificationsQuery.data ?? [];
  const markNotificationRead = useDemoDataMutation((id: string) => demoData.setNotificationRead(id), [demoQueryKeys.notifications]);
  const unreadCount = notifications.filter(n => !n.read).length;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/students${searchQuery.trim() ? `?q=${encodeURIComponent(searchQuery.trim())}` : ''}`);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const openNotification = async (notification: Notification) => {
    try {
      await markNotificationRead.mutateAsync(notification.id);
      setShowNotifications(false);
      if (notification.link) navigate(notification.link);
    } catch (error) {
      toast.error('Could not open notification', { description: error instanceof Error ? error.message : 'Please try again.' });
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 h-16 bg-surface-0 dark:bg-surface-950 border-b border-gray-200 dark:border-gray-800 z-50">
      <div className="h-full px-4 sm:px-6 flex items-center justify-between">
        {/* Left: Logo & Mobile Menu */}
        <div className="flex items-center space-x-4">
          {/* Mobile Menu Button */}
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            aria-label="Toggle navigation menu"
            aria-expanded={isMenuOpen}
          >
            <Menu className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>

          {/* Logo */}
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">AI</span>
            </div>
            <div className="hidden sm:block">
              <span className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                Attendance
              </span>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Intelligence Platform
              </p>
            </div>
          </div>
        </div>

        {/* Center: Search */}
        <div className="hidden md:flex flex-1 max-w-xl mx-4 sm:mx-8">
          <form onSubmit={handleSearch} className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search students by name, roll number, or email..."
              className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            />
          </form>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Theme Toggle */}
          <ThemeToggle size="md" variant="button" />

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => {
                const next = !showNotifications;
                setShowNotifications(next);
                if (next) void queryClient.invalidateQueries({ queryKey: demoQueryKeys.notifications });
              }}
              className="p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors relative"
              aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
              aria-haspopup="true"
              aria-expanded={showNotifications}
            >
              <Bell className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span aria-hidden="true" className="absolute top-1 right-1 w-2 h-2 bg-danger-500 rounded-full"></span>
              )}
            </button>

            {/* Notifications Dropdown */}
            {showNotifications && (
              <div role="region" aria-label="Recent notifications" className="absolute right-0 mt-2 w-80 bg-surface-0 dark:bg-surface-950 border border-gray-200 dark:border-gray-800 rounded-lg shadow-lg overflow-hidden z-50">
                <div className="p-3 border-b border-gray-200 dark:border-gray-800">
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Notifications</h2>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                  <p className="p-4 text-sm text-gray-600 dark:text-gray-400">No notifications.</p>
                  ) : notifications.slice(0, 5).map((notification) => (
                  <button
                    type="button"
                    key={notification.id}
                    onClick={() => void openNotification(notification)}
                    className={`block w-full border-b border-gray-100 p-3 text-left hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900 ${
                      !notification.read ? 'bg-primary-50 dark:bg-primary-900/10' : ''
                    }`}
                  >
                    <span className="block text-sm text-gray-900 dark:text-gray-100">{notification.title}</span>
                    <span className="mt-1 block text-xs text-gray-600 dark:text-gray-400">{notification.message}</span>
                    <span className="mt-1 block text-xs text-gray-600 dark:text-gray-400">{notification.timestamp}</span>
                  </button>
                  ))}
                </div>
                <div className="p-2 border-t border-gray-200 dark:border-gray-800">
                  <button onClick={() => { setShowNotifications(false); navigate('/notifications'); }} className="w-full text-center text-sm font-medium text-primary-600 dark:text-primary-400 hover:underline py-1">
                    View all notifications
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* User Menu */}
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              aria-expanded={showUserMenu}
              className="flex items-center space-x-2 p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            >
              <div className="w-6 h-6 bg-primary-500 rounded-full flex items-center justify-center">
                <User className="w-3 h-3 text-white" />
              </div>
              <span className="hidden sm:inline text-sm font-medium text-gray-700 dark:text-gray-300">
                {user?.name ?? 'Demo User'}
              </span>
            </button>

            {/* User Dropdown */}
            {showUserMenu && (
              <div role="region" aria-label="Account options" className="absolute right-0 mt-2 w-48 bg-surface-0 dark:bg-surface-950 border border-gray-200 dark:border-gray-800 rounded-lg shadow-lg overflow-hidden z-50">
                <div className="p-3 border-b border-gray-200 dark:border-gray-800">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{user?.name ?? 'Demo User'}</p>
                  <p className="text-xs capitalize text-gray-600 dark:text-gray-400">{user?.role ?? 'demo account'}</p>
                </div>
                <div className="py-1">
                  <button
                    onClick={() => {
                      navigate('/profile');
                      setShowUserMenu(false);
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center space-x-2"
                  >
                    <User className="w-4 h-4" />
                    <span>Profile</span>
                  </button>
                  <button
                    onClick={() => {
                      navigate('/settings');
                      setShowUserMenu(false);
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center space-x-2"
                  >
                    <Settings className="w-4 h-4" />
                    <span>Settings</span>
                  </button>
                  <div className="border-t border-gray-200 dark:border-gray-800 my-1" />
                  <button
                    onClick={handleLogout}
                    className="w-full px-3 py-2 text-left text-sm text-danger-600 dark:text-danger-400 hover:bg-danger-50 dark:hover:bg-danger-900/10 flex items-center space-x-2"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default TopNavigation;
export { TopNavigation };
