import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { parseApiError } from '../api/axios';
import Layout from '../components/Layout';
import EmptyState from '../onboarding/EmptyState';
import { formatRelativeTime, getNotificationPath } from '../utils/notifications';

const PAGE_SIZE = 20;

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    try {
      const response = await api.get('/notifications', {
        params: { page, limit: PAGE_SIZE }
      });
      setNotifications(response.data?.notifications || []);
      setTotal(Number(response.headers['x-total-count'] || 0));
      setError('');
    } catch (requestError) {
      setError(parseApiError(requestError, 'Could not load notifications.').message);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  async function openNotification(notification) {
    try {
      if (!notification.isRead) {
        await api.patch(`/notifications/${notification._id}/read`);
      }
      navigate(getNotificationPath(notification));
    } catch (requestError) {
      setError(parseApiError(requestError, 'Could not open this notification.').message);
    }
  }

  async function markAllRead() {
    setLoading(true);
    try {
      await api.patch('/notifications/read-all');
      await loadNotifications();
    } catch (requestError) {
      setError(parseApiError(requestError, 'Could not mark notifications as read.').message);
      setLoading(false);
    }
  }

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <Layout title="Notifications" subtitle="Updates that need your attention">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="font-semibold text-slate-900">All notifications</h2>
            <p className="mt-1 text-xs text-slate-500">{total} total</p>
          </div>
          <button type="button" onClick={markAllRead} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            Mark all as read
          </button>
        </div>
        {error && <p role="alert" className="px-5 py-3 text-sm text-rose-700">{error}</p>}
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading notifications...</p>
        ) : notifications.length === 0 ? (
          <EmptyState message="You do not have any notifications yet. Project updates will appear here." />
        ) : (
          <div className="divide-y divide-slate-100">
            {notifications.map((notification) => (
              <button
                type="button"
                key={notification._id}
                onClick={() => openNotification(notification)}
                className="flex w-full items-start gap-3 px-5 py-4 text-left hover:bg-slate-50"
              >
                <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${notification.isRead ? 'bg-transparent' : 'bg-indigo-600'}`} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-slate-800">{notification.message}</span>
                  <span className="mt-1 block text-xs text-slate-500">{formatRelativeTime(notification.createdAt)}</span>
                </span>
                {notification.ticketKey && <span className="text-xs font-semibold text-indigo-700">{notification.ticketKey}</span>}
              </button>
            ))}
          </div>
        )}
        {pageCount > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs">
            <span className="text-slate-500">Page {page} of {pageCount}</span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => { setLoading(true); setPage((value) => value - 1); }} className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40">Previous</button>
              <button type="button" disabled={page >= pageCount} onClick={() => { setLoading(true); setPage((value) => value + 1); }} className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </section>
    </Layout>
  );
}
