const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const Project = require('../models/Project');
const User = require('../models/User');

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function sameId(left, right) {
  return String(left?._id || left) === String(right?._id || right);
}

function getRecipientIds(recipientIds, actorId) {
  const recipients = Array.isArray(recipientIds) ? recipientIds : [recipientIds];
  return [...new Set(
    recipients
      .filter(Boolean)
      .map((id) => String(id._id || id))
      .filter((id) => mongoose.isValidObjectId(id) && !sameId(id, actorId))
  )];
}

function notify({
  recipientIds,
  actorId,
  type,
  message,
  entityType,
  entityId,
  projectId,
  ticketKey
}) {
  setImmediate(async () => {
    try {
      const uniqueRecipientIds = getRecipientIds(recipientIds, actorId);
      if (!uniqueRecipientIds.length) return;

      const activeUsers = await User.find({
        _id: { $in: uniqueRecipientIds },
        isActive: true
      }).select('_id');
      if (!activeUsers.length) return;

      await Notification.insertMany(activeUsers.map((user) => ({
        recipientId: user._id,
        actorId,
        type,
        message: String(message).slice(0, 300),
        entityType,
        entityId,
        projectId,
        ticketKey
      })));
    } catch (error) {
      console.error('Failed to create notification:', error);
    }
  });
}

async function getAccessibleProjectIds(currentUser) {
  if (currentUser.role === 'admin') return null;

  const filterByRole = {
    manager: { managerId: currentUser._id },
    developer: { teamMembers: currentUser._id },
    client: { clientId: currentUser._id }
  }[currentUser.role];
  if (!filterByRole) {
    throw httpError(403, 'Access denied for this role');
  }

  const projects = await Project.find(filterByRole).select('_id');
  return projects.map((project) => project._id);
}

async function getScopedFilter(currentUser, unreadOnly) {
  const filter = { recipientId: currentUser._id };
  if (unreadOnly) filter.isRead = false;

  const projectIds = await getAccessibleProjectIds(currentUser);
  if (projectIds) filter.projectId = { $in: projectIds };
  return filter;
}

async function getNotifications(currentUser, { unread = false, page = 1, limit = 25 } = {}) {
  const currentPage = Number(page);
  const pageSize = Number(limit);
  if (
    !Number.isInteger(currentPage) || currentPage < 1 ||
    !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100
  ) {
    throw httpError(400, 'Page must be positive and limit must be between 1 and 100');
  }

  const filter = await getScopedFilter(currentUser, unread);
  const [total, notifications] = await Promise.all([
    Notification.countDocuments(filter),
    Notification.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((currentPage - 1) * pageSize)
      .limit(pageSize)
  ]);
  return { notifications, total };
}

async function getUnreadCount(currentUser) {
  const filter = await getScopedFilter(currentUser, true);
  return Notification.countDocuments(filter);
}

async function markNotificationRead(notificationId, currentUser) {
  const filter = await getScopedFilter(currentUser, false);
  filter._id = notificationId;
  const notification = await Notification.findOneAndUpdate(
    filter,
    { $set: { isRead: true, readAt: new Date() } },
    { new: true }
  );
  if (!notification) {
    throw httpError(404, 'Notification not found');
  }
  return notification;
}

async function markAllNotificationsRead(currentUser) {
  const filter = await getScopedFilter(currentUser, true);
  const result = await Notification.updateMany(
    filter,
    { $set: { isRead: true, readAt: new Date() } }
  );
  return result.modifiedCount;
}

module.exports = {
  notify,
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead
};
