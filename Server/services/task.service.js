const mongoose = require('mongoose');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Bug = require('../models/Bug');
const CodeReview = require('../models/CodeReview');
const { canUserAccessProject } = require('../middleware/projectAccess.middleware');
const { logActivity } = require('./activityLog.service');
const { generateProjectTicketKey } = require('../utils/ticketKey.util');

const taskStatuses = ['todo', 'in_progress', 'in_review', 'done'];
const taskPriorities = ['low', 'medium', 'high', 'critical'];
const taskPopulate = [
  { path: 'projectId', select: 'name key' },
  { path: 'assignedTo', select: 'name email profile' }
];

const STALLED_HOURS = Number(process.env.STALLED_HOURS) || 48;

function computeTaskStalledMeta(task) {
  if (
    task.isBlocked ||
    !['in_progress', 'in_review'].includes(task.status)
  ) {
    return { isStalled: false, stalledHours: 0 };
  }
  const reference = task.statusChangedAt || task.updatedAt || task.createdAt;
  const elapsedHours = (Date.now() - new Date(reference).getTime()) / 3600000;
  if (!Number.isFinite(elapsedHours) || elapsedHours <= STALLED_HOURS) {
    return { isStalled: false, stalledHours: 0 };
  }
  return { isStalled: true, stalledHours: Number(elapsedHours.toFixed(1)) };
}

function attachTaskReadMeta(task) {
  if (!task) return task;
  const plain = typeof task.toObject === 'function' ? task.toObject() : { ...task };
  return { ...plain, ...computeTaskStalledMeta(plain) };
}

async function evaluateTaskCompletion(taskId) {
  const task = await Task.findById(taskId);
  if (!task) {
    throw httpError(404, 'Task not found');
  }
  const [bugs, reviews] = await Promise.all([
    Bug.find({ linkedTaskId: taskId, status: { $in: ['open', 'in_progress', 'reopened'] } })
      .select('ticketKey title status'),
    CodeReview.find({ taskId, status: { $in: ['pending', 'changes_requested'] } })
      .select('ticketKey taskId status')
  ]);
  const blockers = [
    ...bugs.map((bug) => ({
      type: 'bug',
      id: bug._id,
      ticketKey: bug.ticketKey || null,
      title: bug.title,
      status: bug.status
    })),
    ...reviews.map((review) => ({
      type: 'review',
      id: review._id,
      ticketKey: review.ticketKey || null,
      title: 'Code review',
      status: review.status
    }))
  ];
  return { canComplete: blockers.length === 0, blockers };
}

async function transitionTaskStatus(taskId, newStatus, currentUser, { task: existingTask, skipAuthorization = false } = {}) {
  if (!taskStatuses.includes(newStatus)) {
    throw httpError(400, 'Task status is invalid');
  }
  const task = existingTask || await Task.findById(taskId);
  if (!task) throw httpError(404, 'Task not found');
  const project = await getProjectForTask(task);
  if (!canUserAccessProject(currentUser, project)) {
    throw httpError(403, 'Access denied for this task');
  }
  const isProjectManager = idsEqual(project.managerId, currentUser._id);
  const isAssignedDeveloper = currentUser.role === 'developer' && idsEqual(task.assignedTo, currentUser._id);
  if (!skipAuthorization && currentUser.role !== 'admin' && !isProjectManager && !isAssignedDeveloper) {
    throw httpError(403, 'You cannot change this task status');
  }
  if (task.status === newStatus) {
    return attachTaskReadMeta(await populateTask(task));
  }
  if (newStatus === 'done') {
    const evaluation = await evaluateTaskCompletion(taskId);
    if (!evaluation.canComplete) {
      const error = new Error('Cannot mark task done until linked bugs and code reviews are resolved');
      error.statusCode = 409;
      error.blockers = evaluation.blockers;
      throw error;
    }
  }
  const now = new Date();
  task.status = newStatus;
  task.statusChangedAt = now;
  task.completedAt = newStatus === 'done' ? now : null;
  await task.save();
  await logActivity({
    projectId: project._id,
    actorId: currentUser._id,
    action: 'task_status_changed',
    entityType: 'task',
    entityId: task._id,
    metadata: { ticketKey: task.ticketKey, status: newStatus }
  });
  return attachTaskReadMeta(await populateTask(task));
}

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function hasOwn(object, property) {
  return Object.prototype.hasOwnProperty.call(object, property);
}

function idsEqual(left, right) {
  return Boolean(left && right && String(left._id || left) === String(right._id || right));
}

function validateTaskFilters({ status, priority, assignedTo }) {
  if (status !== undefined && status !== '' && !taskStatuses.includes(status)) {
    throw httpError(400, 'Task status is invalid');
  }
  if (priority !== undefined && priority !== '' && !taskPriorities.includes(priority)) {
    throw httpError(400, 'Task priority is invalid');
  }
  if (assignedTo !== undefined && assignedTo !== '' && !mongoose.isValidObjectId(assignedTo)) {
    throw httpError(400, 'Assigned user ID must be a valid MongoDB ID');
  }
}

async function getAccessibleProjectIds(currentUser) {
  let filter;
  if (currentUser.role === 'admin') {
    filter = {};
  } else if (currentUser.role === 'manager') {
    filter = { managerId: currentUser._id };
  } else if (currentUser.role === 'developer') {
    filter = { teamMembers: currentUser._id };
  } else if (currentUser.role === 'client') {
    filter = { clientId: currentUser._id };
  } else {
    throw httpError(403, 'Access denied for this role');
  }

  const projects = await Project.find(filter).select('_id');
  return projects.map((project) => project._id);
}

async function populateTask(task) {
  return task.populate(taskPopulate);
}

function ensureAssignedMember(project, assignedTo) {
  if (
    assignedTo != null &&
    !project.teamMembers.some((member) => idsEqual(member, assignedTo))
  ) {
    throw httpError(400, 'Assigned developer must be a member of this project');
  }
}

async function getProjectForTask(task) {
  const project = await Project.findById(task.projectId);
  if (!project) {
    throw httpError(404, 'Project not found');
  }
  return project;
}

async function createTask(data, currentUser) {
  const project = await Project.findById(data.projectId);
  if (!project) {
    throw httpError(404, 'Project not found');
  }

  if (
    currentUser.role !== 'admin' &&
    !(
      currentUser.role === 'manager' &&
      idsEqual(project.managerId, currentUser._id)
    )
  ) {
    throw httpError(403, 'You cannot create tasks for this project');
  }

  ensureAssignedMember(project, data.assignedTo);
  const ticket = await generateProjectTicketKey(project._id);
  const task = await Task.create({
    title: data.title,
    description: data.description,
    projectId: project._id,
    assignedTo: data.assignedTo || null,
    createdBy: currentUser._id,
    priority: data.priority,
    status: data.status,
    estimatedHours: data.estimatedHours,
    dueDate: data.dueDate,
    completedAt: data.status === 'done' ? new Date() : null,
    ticketNumber: ticket.ticketNumber,
    ticketKey: ticket.ticketKey,
    statusChangedAt: new Date()
  });
  await logActivity({
    projectId: project._id,
    actorId: currentUser._id,
    action: 'task_created',
    entityType: 'task',
    entityId: task._id,
    metadata: { ticketKey: task.ticketKey, title: task.title }
  });
  return attachTaskReadMeta(await populateTask(task));
}

async function getTasks(currentUser, { projectId, status, priority, assignedTo, overdue, blocked, stalled } = {}) {
  validateTaskFilters({ status, priority, assignedTo });

  const filter = {};
  if (projectId) {
    const project = await Project.findById(projectId);
    if (!project) {
      throw httpError(404, 'Project not found');
    }
    if (!canUserAccessProject(currentUser, project)) {
      throw httpError(403, 'Access denied for this project');
    }
    filter.projectId = project._id;
  } else {
    filter.projectId = { $in: await getAccessibleProjectIds(currentUser) };
  }

  if (status) {
    filter.status = status;
  }
  if (priority) {
    filter.priority = priority;
  }
  if (assignedTo) {
    filter.assignedTo = assignedTo;
  }
  if (overdue === 'true') {
    filter.status = status ? { $eq: status, $ne: 'done' } : { $ne: 'done' };
    filter.dueDate = { $lt: new Date() };
  }
  if (blocked === 'true') {
    filter.isBlocked = true;
  }
  if (stalled === 'true') {
    filter.isBlocked = { $ne: true };
    filter.status = { $in: ['in_progress', 'in_review'] };
    filter.statusChangedAt = { $lt: new Date(Date.now() - STALLED_HOURS * 3600000) };
  }

  const tasks = await Task.find(filter).populate(taskPopulate);
  return tasks.map(attachTaskReadMeta);
}

async function getMyTasks(currentUser, { status } = {}) {
  if (status !== undefined && status !== '' && !taskStatuses.includes(status)) {
    throw httpError(400, 'Task status is invalid');
  }

  const filter = { assignedTo: currentUser._id };
  if (status) {
    filter.status = status;
  }

  const tasks = await Task.find(filter)
    .populate({ path: 'projectId', select: 'name key status deadline' })
    .sort({ dueDate: 1 });
  return tasks.map(attachTaskReadMeta);
}

async function getTaskById(taskId, currentUser) {
  const task = await Task.findById(taskId);
  if (!task) {
    throw httpError(404, 'Task not found');
  }

  const project = await getProjectForTask(task);
  if (!canUserAccessProject(currentUser, project)) {
    throw httpError(403, 'Access denied for this task');
  }

  return attachTaskReadMeta(await populateTask(task));
}

async function getTaskByKey(ticketKey, currentUser) {
  if (typeof ticketKey !== 'string' || !ticketKey.trim()) {
    throw httpError(400, 'Ticket key is required');
  }
  const task = await Task.findOne({ ticketKey: ticketKey.trim().toUpperCase() });
  if (!task) throw httpError(404, 'Task not found');
  const project = await getProjectForTask(task);
  if (!canUserAccessProject(currentUser, project)) {
    throw httpError(403, 'Access denied for this task');
  }
  return attachTaskReadMeta(await populateTask(task));
}

async function updateTask(taskId, updates, currentUser) {
  const task = await Task.findById(taskId);
  if (!task) {
    throw httpError(404, 'Task not found');
  }

  const project = await getProjectForTask(task);
  if (
    currentUser.role !== 'admin' &&
    !(
      currentUser.role === 'manager' &&
      idsEqual(project.managerId, currentUser._id)
    )
  ) {
    throw httpError(403, 'You cannot manage tasks for this project');
  }

  if (hasOwn(updates, 'assignedTo')) {
    ensureAssignedMember(project, updates.assignedTo);
    task.assignedTo = updates.assignedTo || null;
  }

  for (const field of ['title', 'description', 'priority', 'estimatedHours', 'dueDate']) {
    if (hasOwn(updates, field)) {
      task[field] = updates[field];
    }
  }

  if (hasOwn(updates, 'status') && updates.status !== task.status) {
    return transitionTaskStatus(taskId, updates.status, currentUser, { task });
  }

  await task.save();
  return attachTaskReadMeta(await populateTask(task));
}

async function updateTaskStatus(taskId, status, currentUser) {
  return transitionTaskStatus(taskId, status, currentUser);
}

async function setTaskBlocked(taskId, { isBlocked, reason }, currentUser) {
  if (typeof isBlocked !== 'boolean') {
    throw httpError(400, 'isBlocked must be a boolean');
  }
  if (isBlocked && (typeof reason !== 'string' || reason.trim().length < 5 || reason.trim().length > 500)) {
    throw httpError(400, 'A blocker reason of 5 to 500 characters is required');
  }
  if (currentUser.role === 'client') {
    throw httpError(403, 'Clients cannot flag task blockers');
  }
  const task = await Task.findById(taskId);
  if (!task) throw httpError(404, 'Task not found');
  const project = await getProjectForTask(task);
  if (!canUserAccessProject(currentUser, project)) {
    throw httpError(403, 'Access denied for this task');
  }
  if (task.status === 'done') {
    throw httpError(400, 'Cannot block a completed task');
  }
  const isManager = currentUser.role === 'manager' && idsEqual(project.managerId, currentUser._id);
  const isAssignedDeveloper = currentUser.role === 'developer' && idsEqual(task.assignedTo, currentUser._id);
  if (currentUser.role !== 'admin' && !isManager && !isAssignedDeveloper) {
    throw httpError(403, 'You cannot flag this task as blocked');
  }
  if (isBlocked) {
    task.isBlocked = true;
    task.blockedReason = reason.trim();
    task.blockedAt = new Date();
    task.blockedBy = currentUser._id;
  } else {
    task.isBlocked = false;
    task.blockedReason = '';
    task.blockedAt = null;
    task.blockedBy = null;
  }
  await task.save();
  await logActivity({
    projectId: project._id,
    actorId: currentUser._id,
    action: isBlocked ? 'task_blocked' : 'task_unblocked',
    entityType: 'task',
    entityId: task._id,
    metadata: { ticketKey: task.ticketKey, reason: isBlocked ? task.blockedReason : '' }
  });
  return attachTaskReadMeta(await populateTask(task));
}

module.exports = {
  createTask,
  getTasks,
  getMyTasks,
  getTaskById,
  getTaskByKey,
  updateTask,
  updateTaskStatus,
  transitionTaskStatus,
  evaluateTaskCompletion,
  computeTaskStalledMeta,
  setTaskBlocked
};
