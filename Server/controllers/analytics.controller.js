const analyticsService = require('../services/analytics.service');

function forwardAsyncErrors(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res)).catch(next);
  };
}

const getDashboard = forwardAsyncErrors(async (req, res) => {
  const analytics = await analyticsService.getDashboardAnalytics(req.user, {
    range: req.query.range || '90d'
  });
  return res.status(200).json({ success: true, ...analytics });
});

const getProjectAnalytics = forwardAsyncErrors(async (req, res) => {
  const analytics = await analyticsService.getProjectAnalytics(
    req.params.projectId,
    req.user,
    { range: req.query.range || '90d' }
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

const getMyImpact = forwardAsyncErrors(async (req, res) => {
  const impact = await analyticsService.getMyImpact(req.user, {
    range: req.query.range || '90d'
  });
  return res.status(200).json({ success: true, ...impact });
});

const exportMyImpact = forwardAsyncErrors(async (req, res) => {
  const range = req.query.range || '90d';
  const csv = await analyticsService.getMyImpactCsv(req.user, { range });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="my-impact-${range}.csv"`);
  return res.status(200).send(csv);
});

module.exports = {
  getDashboard,
  getProjectAnalytics,
  getWorkload,
  getQuality,
  getMyImpact,
  exportMyImpact
};
