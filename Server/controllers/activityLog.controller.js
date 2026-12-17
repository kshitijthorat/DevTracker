const activityLogService = require('../services/activityLog.service');

function forwardAsyncErrors(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res)).catch(next);
  };
}

const getProjectActivityLogs = forwardAsyncErrors(async (req, res) => {
  const logs = await activityLogService.getProjectActivityLogs(
    req.params.projectId,
    req.user,
    { limit: req.query.limit }
  );
  return res.status(200).json({ success: true, count: logs.length, logs });
});

module.exports = { getProjectActivityLogs };
