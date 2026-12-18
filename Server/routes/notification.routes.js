const express = require('express');
const { param, query } = require('express-validator');

const { protect } = require('../middleware/auth.middleware');
const { validateRequest } = require('../middleware/validate.middleware');
const notificationController = require('../controllers/notification.controller');

const router = express.Router();

router.use(protect);
router.get('/unread-count', notificationController.getUnreadCount);
router.patch('/read-all', notificationController.markAllNotificationsRead);
router.get(
  '/',
  query('unread').optional().isIn(['true', 'false']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  validateRequest,
  notificationController.getNotifications
);
router.patch(
  '/:id/read',
  param('id').isMongoId(),
  validateRequest,
  notificationController.markNotificationRead
);

module.exports = router;
