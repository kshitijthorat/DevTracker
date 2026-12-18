import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import api, { parseApiError } from '../api/axios';
import { formatRelativeTime, getNotificationPath } from '../utils/notifications';
import EmptyState from '../onboarding/EmptyState';

export default function NotificationBell() {
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState('');
  const pollTimer = useRef(null);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const response = await api.get('/notifications/unread-count');
      setUnreadCount(response.data?.count || 0);
    } catch (requestError) {
      setError(parseApiError(requestError, 'Could not refresh notifications.').message);
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    try {
      const response = await api.get('/notifications', { params: { page: 1, limit: 10 } });
      setNotifications(response.data?.notifications || []);
      setError('');
    } catch (requestError) {
      setError(parseApiError(requestError, 'Could not load notifications.').message);
    }
  }, []);

  useEffect(() => {
    function updatePolling() {
      if (document.visibilityState !== 'visible') {
        window.clearInterval(pollTimer.current);
        pollTimer.current = null;
        return;
      }

      refreshUnreadCount();
      if (!pollTimer.current) {
        pollTimer.current = window.setInterval(refreshUnreadCount, 30000);
      }
    }

    updatePolling();
    document.addEventListener('visibilitychange', updatePolling);
    return () => {
      document.removeEventListener('visibilitychange', updatePolling);
      window.clearInterval(pollTimer.current);
    };
  }, [refreshUnreadCount]);

  async function markNotificationRead(notification) {
    try {
      if (!notification.isRead) {
        await api.patch(`/notifications/${notification._id}/read`);
        setNotifications((current) => current.map((item) =>
          item._id === notification._id ? { ...item, isRead: true } : item
        ));
        setUnreadCount((count) => Math.max(0, count - 1));
      }
      setIsOpen(false);
      navigate(getNotificationPath(notification));
    } catch (requestError) {
      setError(parseApiError(requestError, 'Could not open this notification.').message);
    }
  }

  async function markAllRead() {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
      setError('');
    } catch (requestError) {
      setError(parseApiError(requestError, 'Could not mark notifications as read.').message);
    }
  }

  return (
    <div className="relative">
      <button
        data-tour="notification-bell"
        type="button"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={isOpen}
        onClick={() => {
          const nextOpen = !isOpen;
          setIsOpen(nextOpen);
          if (nextOpen) loadNotifications();
        }}
        className="relative inline-flex items-center justify-center w-9 h-9 rounded-full text-[#6E6E73] hover:bg-black/[0.05]"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-[#0071E3] text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-11 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-black/[0.08] bg-white/90 backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.12)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-900">Notifications</h2>
            <button type="button" onClick={markAllRead} className="text-xs font-medium text-indigo-700 hover:text-indigo-900">
              Mark all as read
            </button>
          </div>
          {error && <p role="alert" className="px-4 py-2 text-xs text-rose-700">{error}</p>}
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <EmptyState message="You are all caught up. New project updates will appear here." />
            ) : notifications.map((notification) => (
              <button
                type="button"
                key={notification._id}
                onClick={() => markNotificationRead(notification)}
                className="flex w-full items-start gap-3 border-b border-slate-100 px-4 py-3 text-left hover:bg-slate-50"
              >
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.isRead ? 'bg-transparent' : 'bg-indigo-600'}`} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-slate-800">{notification.message}</span>
                  <span className="mt-1 block text-xs text-slate-500">{formatRelativeTime(notification.createdAt)}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="border-t border-slate-100 px-4 py-3 text-center">
            <Link to="/notifications" onClick={() => setIsOpen(false)} className="text-sm font-semibold text-indigo-700 hover:text-indigo-900">
              View all notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
