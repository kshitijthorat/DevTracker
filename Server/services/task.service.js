const mongoose = require('mongoose');
const Project = require('../models/Project');
const Task = require('../models/Task');
const { canUserAccessProject } = require('../middleware/projectAccess.middleware');

const taskStatuses = ['todo', 'in_progress', 'in_review', 'done'];
const taskPriorities = ['low', 'medium', 'high', 'critical'];
const taskPopulate = [
  { path: 'projectId', select: 'name key' },
  { path: 'assignedTo', select: 'name email profile' }
];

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
    completedAt: data.status === 'done' ? new Date() : null
  });
  return populateTask(task);
}

async function getTasks(currentUser, { projectId, status, priority, assignedTo, overdue } = {}) {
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

  return Task.find(filter).populate(taskPopulate);
}

async function getMyTasks(currentUser, { status } = {}) {
  if (status !== undefined && status !== '' && !taskStatuses.includes(status)) {
    throw httpError(400, 'Task status is invalid');
  }

  const filter = { assignedTo: currentUser._id };
  if (status) {
    filter.status = status;
  }

  return Task.find(filter)
    .populate({ path: 'projectId', select: 'name key status deadline' })
    .sort({ dueDate: 1 });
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

  return populateTask(task);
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
    if (!taskStatuses.includes(updates.status)) {
      throw httpError(400, 'Task status is invalid');
    }
    task.status = updates.status;
    task.completedAt = updates.status === 'done' ? new Date() : null;
  }

  await task.save();
  return populateTask(task);
}

async function updateTaskStatus(taskId, status, currentUser) {
  if (!taskStatuses.includes(status)) {
    throw httpError(400, 'Task status is invalid');
  }

  const task = await Task.findById(taskId);
  if (!task) {
    throw httpError(404, 'Task not found');
  }

  const project = await getProjectForTask(task);
  if (!canUserAccessProject(currentUser, project)) {
    throw httpError(403, 'Access denied for this task');
  }

  const isProjectManager = idsEqual(project.managerId, currentUser._id);
  const isAssignedDeveloper = currentUser.role === 'developer' &&
    idsEqual(task.assignedTo, currentUser._id);

  if (currentUser.role !== 'admin' && !isProjectManager && !isAssignedDeveloper) {
    throw httpError(403, 'You cannot change this task status');
  }

  task.status = status;
  task.completedAt = status === 'done' ? new Date() : null;
  await task.save();
  return populateTask(task);
}

module.exports = {
  createTask,
  getTasks,
  getMyTasks,
  getTaskById,
  updateTask,
  updateTaskStatus
};
