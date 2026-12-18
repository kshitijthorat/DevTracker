const notificationService = require('../services/notification.service');

function forwardAsyncErrors(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res)).catch(next);
  };
}

const getNotifications = forwardAsyncErrors(async (req, res) => {
  const unread = req.query.unread === 'true';
  const { notifications, total } = await notificationService.getNotifications(req.user, {
    unread,
    page: req.query.page,
    limit: req.query.limit
  });
  res.setHeader('X-Total-Count', String(total));
  return res.status(200).json({ success: true, count: notifications.length, notifications });
});

const getUnreadCount = forwardAsyncErrors(async (req, res) => {
  const count = await notificationService.getUnreadCount(req.user);
  return res.status(200).json({ success: true, count });
});

const markNotificationRead = forwardAsyncErrors(async (req, res) => {
  const notification = await notificationService.markNotificationRead(req.params.id, req.user);
  return res.status(200).json({ success: true, notification });
});

const markAllNotificationsRead = forwardAsyncErrors(async (req, res) => {
  const modifiedCount = await notificationService.markAllNotificationsRead(req.user);
  return res.status(200).json({ success: true, modifiedCount });
});

module.exports = {
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead
};
