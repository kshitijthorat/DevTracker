const taskService = require('../services/task.service');

function forwardAsyncErrors(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res)).catch(next);
  };
}

const getTasks = forwardAsyncErrors(async (req, res) => {
  const tasks = await taskService.getTasks(req.user, {
    projectId: req.query.projectId,
    status: req.query.status,
    priority: req.query.priority,
    assignedTo: req.query.assignedTo,
    overdue: req.query.overdue
  });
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

module.exports = { getTasks, getMyTasks, createTask, getTask, updateTask, updateTaskStatus };
