export function getNotificationPath(notification) {
  const params = new URLSearchParams();
  const tabs = {
    task: 'tasks',
    bug: 'bugs',
    review: 'reviews',
    release: 'releases'
  };
  const tab = tabs[notification.entityType] || 'tasks';
  params.set('tab', tab);
  if (notification.ticketKey && ['tasks', 'bugs'].includes(tab)) {
    params.set(tab === 'bugs' ? 'bugQ' : 'q', notification.ticketKey);
  }
  return `/projects/${notification.projectId}?${params.toString()}`;
}

export function formatRelativeTime(value) {
  const elapsedSeconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60]
  ];
  const unit = units.find(([, seconds]) => Math.abs(elapsedSeconds) >= seconds);
  if (!unit) return formatter.format(Math.round(elapsedSeconds), 'second');
  return formatter.format(Math.round(elapsedSeconds / unit[1]), unit[0]);
}
