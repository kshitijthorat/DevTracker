const taskService = require('../services/task.service');

function forwardAsyncErrors(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res)).catch(next);
  };
}

const getTasks = forwardAsyncErrors(async (req, res) => {
  const { tasks, total } = await taskService.getTasks(req.user, {
    projectId: req.query.projectId,
    status: req.query.status,
    priority: req.query.priority,
    assignedTo: req.query.assignedTo,
    assignee: req.query.assignee,
    q: req.query.q,
    overdue: req.query.overdue,
    blocked: req.query.blocked,
    stalled: req.query.stalled,
    page: req.query.page,
    limit: req.query.limit
  });
  res.setHeader('X-Total-Count', String(total));
  return res.status(200).json({ success: true, count: tasks.length, tasks });
});

const getMyTasks = forwardAsyncErrors(async (req, res) => {
  const tasks = await taskService.getMyTasks(req.user, { status: req.query.status });
  return res.status(200).json({ success: true, count: tasks.length, tasks });
});

const createTask = forwardAsyncErrors(async (req, res) => {
  const task = await taskService.createTask(req.body, req.user);
  return res.status(201).json({ success: true, task });
});

const getTask = forwardAsyncErrors(async (req, res) => {
  const task = await taskService.getTaskById(req.params.id, req.user);
  return res.status(200).json({ success: true, task });
});

const updateTask = forwardAsyncErrors(async (req, res) => {
  const task = await taskService.updateTask(req.params.id, req.body, req.user);
  return res.status(200).json({ success: true, task });
});

const updateTaskStatus = forwardAsyncErrors(async (req, res) => {
  const task = await taskService.updateTaskStatus(req.params.id, req.body.status, req.user);
  return res.status(200).json({ success: true, task });
});

const getTaskByKey = forwardAsyncErrors(async (req, res) => {
  const task = await taskService.getTaskByKey(req.params.ticketKey, req.user);
  return res.status(200).json({ success: true, task });
});

const setTaskBlocked = forwardAsyncErrors(async (req, res) => {
  const task = await taskService.setTaskBlocked(req.params.id, {
    isBlocked: req.body.isBlocked,
    reason: req.body.reason
  }, req.user);
  return res.status(200).json({ success: true, task });
});

const addAcceptanceCriterion = forwardAsyncErrors(async (req, res) => {
  const task = await taskService.addAcceptanceCriterion(req.params.id, req.body.text, req.user);
  return res.status(201).json({ success: true, task });
});

const updateAcceptanceCriterion = forwardAsyncErrors(async (req, res) => {
  const task = await taskService.updateAcceptanceCriterion(
    req.params.id,
    req.params.criterionId,
    req.body,
    req.user
  );
  return res.status(200).json({ success: true, task });
});

const deleteAcceptanceCriterion = forwardAsyncErrors(async (req, res) => {
  const task = await taskService.deleteAcceptanceCriterion(
    req.params.id,
    req.params.criterionId,
    req.user
  );
  return res.status(200).json({ success: true, task });
});

module.exports = {
  getTasks,
  getMyTasks,
  createTask,
  getTask,
  getTaskByKey,
  updateTask,
  updateTaskStatus,
  setTaskBlocked,
  addAcceptanceCriterion,
  updateAcceptanceCriterion,
  deleteAcceptanceCriterion
};
