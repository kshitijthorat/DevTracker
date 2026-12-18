const express = require('express');

const { protect } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const analyticsController = require('../controllers/analytics.controller');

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
router.get('/dashboard', analyticsController.getDashboard);
router.get('/projects/:projectId', analyticsController.getProjectAnalytics);
router.get(
  '/workload',
  authorizeRoles('admin', 'manager'),
  analyticsController.getWorkload
);
router.get('/quality', analyticsController.getQuality);

module.exports = router;
