const analyticsService = require('../services/analytics.service');

function forwardAsyncErrors(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res)).catch(next);
  };
}

const getDashboard = forwardAsyncErrors(async (req, res) => {
  const analytics = await analyticsService.getDashboardAnalytics(req.user);
  return res.status(200).json({ success: true, ...analytics });
});

const getProjectAnalytics = forwardAsyncErrors(async (req, res) => {
  const analytics = await analyticsService.getProjectAnalytics(
    req.params.projectId,
    req.user
  );
  return res.status(200).json({ success: true, ...analytics });
});

const getWorkload = forwardAsyncErrors(async (req, res) => {
  const analytics = await analyticsService.getWorkloadAnalytics(req.user, {
    projectId: req.query.projectId
  });
  return res.status(200).json({ success: true, ...analytics });
});

const getQuality = forwardAsyncErrors(async (req, res) => {
  const analytics = await analyticsService.getQualityAnalytics(req.user, {
    projectId: req.query.projectId
  });
  return res.status(200).json({ success: true, ...analytics });
});

module.exports = {
  getDashboard,
  getProjectAnalytics,
  getWorkload,
  getQuality
};
