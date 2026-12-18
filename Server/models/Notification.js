const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  actorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: [
      'task_assigned',
      'task_blocked',
      'task_auto_completed',
      'bug_reported',
      'bug_assigned',
      'bug_reopened',
      'review_requested',
      'review_approved',
      'review_changes_requested',
      'comment_added'
    ],
    required: true
  },
  message: {
    type: String,
    required: true,
    maxlength: 300
  },
  entityType: {
    type: String,
    enum: ['task', 'bug', 'review', 'release'],
    required: true
  },
  entityId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  ticketKey: {
    type: String,
    trim: true
  },
  isRead: {
    type: Boolean,
    default: false,
    required: true
  },
  readAt: {
    type: Date,
    default: null
  }
}, { timestamps: true });

notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7776000 });

module.exports = mongoose.model('Notification', notificationSchema);
