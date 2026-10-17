import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, Trash2, CheckCheck } from 'lucide-react';
import { AnimatedFade, AnimatedSlideUp } from '../../components/ui/animations';
import { demoData } from '../../services/demoData';
import type { Notification } from '../../types';

const tone: Record<Notification['type'], string> = {
  attendance: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  alert: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  system: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
  report: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
};

const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<Notification[] | null>(null);

  useEffect(() => {
    let active = true;
    demoData.listNotifications().then((n) => active && setItems(n));
    return () => {
      active = false;
    };
  }, []);

  const markRead = async (id: string) => {
    await demoData.setNotificationRead(id);
    setItems((cur) => (cur ?? []).map((n) => (n.id === id ? { ...n, read: true } : n)));
  };
  const markAll = async () => {
    await demoData.setAllNotificationsRead();
    setItems((cur) => (cur ?? []).map((n) => ({ ...n, read: true })));
  };
  const clearAll = async () => {
    await demoData.clearNotifications();
    setItems([]);
  };

  const unread = (items ?? []).filter((n) => !n.read).length;

  return (
    <AnimatedFade>
      <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
        <AnimatedSlideUp>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">Notifications</h1>
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1">
                {unread > 0 ? `${unread} unread` : 'All caught up'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={markAll} className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 inline-flex items-center gap-2">
                <CheckCheck className="w-4 h-4" aria-hidden="true" /> Mark all read
              </button>
              <button onClick={clearAll} className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 inline-flex items-center gap-2">
                <Trash2 className="w-4 h-4" aria-hidden="true" /> Clear all
              </button>
            </div>
          </div>
        </AnimatedSlideUp>

        <AnimatedSlideUp delay={0.05}>
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
            {items === null && <div className="p-12 text-center text-gray-600 dark:text-gray-400">Loading…</div>}
            {items !== null && items.length === 0 && (
              <div className="p-12 text-center text-gray-600 dark:text-gray-400">
                <Bell className="w-10 h-10 mx-auto mb-3 text-gray-400" aria-hidden="true" />
                No notifications.
              </div>
            )}
            {items !== null && items.length > 0 && (
              <ul className="divide-y divide-gray-200 dark:divide-gray-800">
                {items.map((n) => (
                  <li key={n.id} className={`flex items-start gap-3 p-4 ${n.read ? '' : 'bg-primary-50 dark:bg-primary-900/10'}`}>
                    <span className={`mt-0.5 px-2 py-1 rounded-md text-xs font-medium ${tone[n.type]}`}>{n.type}</span>
                    <div className="flex-1 min-w-0">
                      <button
                        onClick={() => {
                          markRead(n.id);
                          if (n.link) navigate(n.link);
                        }}
                        className="text-left"
                      >
                        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{n.title}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{n.message}</p>
                      </button>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">{n.timestamp}</p>
                    </div>
                    {!n.read && (
                      <button onClick={() => markRead(n.id)} aria-label={`Mark "${n.title}" as read`} className="p-1 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                        <Check className="w-4 h-4" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </AnimatedSlideUp>
      </div>
    </AnimatedFade>
  );
};

export default NotificationsPage;
