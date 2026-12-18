const bugService = require('../services/bug.service');

function forwardAsyncErrors(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res)).catch(next);
  };
}

const getBugs = forwardAsyncErrors(async (req, res) => {
  const { bugs, total } = await bugService.getBugs(req.user, {
    projectId: req.query.projectId,
    status: req.query.status,
    severity: req.query.severity,
    reopenedOnly: req.query.reopenedOnly,
    q: req.query.q,
    page: req.query.page,
    limit: req.query.limit
  });
  res.setHeader('X-Total-Count', String(total));
  return res.status(200).json({ success: true, count: bugs.length, bugs });
});

const createBug = forwardAsyncErrors(async (req, res) => {
  const bug = await bugService.createBug(req.body, req.user);
  return res.status(201).json({ success: true, bug });
});

const updateBug = forwardAsyncErrors(async (req, res) => {
  const bug = await bugService.updateBug(req.params.id, req.body, req.user);
  return res.status(200).json({ success: true, bug });
});

const reopenBug = forwardAsyncErrors(async (req, res) => {
  const bug = await bugService.reopenBug(req.params.id, req.body.reason, req.user);
  return res.status(200).json({ success: true, bug });
});

const getBugByKey = forwardAsyncErrors(async (req, res) => {
  const bug = await bugService.getBugByKey(req.params.ticketKey, req.user);
  return res.status(200).json({ success: true, bug });
});

module.exports = { getBugs, createBug, updateBug, reopenBug, getBugByKey };
