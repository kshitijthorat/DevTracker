const express = require('express');

const { protect } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const analyticsController = require('../controllers/analytics.controller');
const { validateRequest } = require('../middleware/validate.middleware');
const {
  dashboardAnalyticsValidator,
  projectAnalyticsValidator
} = require('../validators/analytics.validator');

const router = express.Router();

router.use(protect);
router.get(
  '/my-impact/export',
  authorizeRoles('developer'),
  analyticsController.exportMyImpact
);
router.get(
  '/my-impact',
  authorizeRoles('developer'),
  analyticsController.getMyImpact
);
router.get(
  '/dashboard',
  ...dashboardAnalyticsValidator,
  validateRequest,
  analyticsController.getDashboard
);
router.get(
  '/projects/:projectId',
  ...projectAnalyticsValidator,
  validateRequest,
  analyticsController.getProjectAnalytics
);
router.get(
  '/workload',
  authorizeRoles('admin', 'manager'),
  analyticsController.getWorkload
);
router.get('/quality', analyticsController.getQuality);

module.exports = router;
