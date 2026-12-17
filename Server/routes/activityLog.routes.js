const express = require('express');

const { protect } = require('../middleware/auth.middleware');
const { validateRequest } = require('../middleware/validate.middleware');
const activityLogController = require('../controllers/activityLog.controller');
const { getActivityLogsValidator } = require('../validators/comment.validator');

const router = express.Router();

router.use(protect);
router.get(
  '/project/:projectId',
  ...getActivityLogsValidator,
  validateRequest,
  activityLogController.getProjectActivityLogs
);

module.exports = router;
