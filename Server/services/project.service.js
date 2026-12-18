const mongoose = require('mongoose');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Bug = require('../models/Bug');
const CodeReview = require('../models/CodeReview');
const Comment = require('../models/Comment');
const ActivityLog = require('../models/ActivityLog');
const Release = require('../models/Release');
const Notification = require('../models/Notification');
const User = require('../models/User');

const projectStatuses = ['planning', 'active', 'on_hold', 'completed', 'cancelled'];
const projectPopulate = [
  { path: 'managerId', select: 'name email role profile' },
  { path: 'clientId', select: 'name email role profile' },
  { path: 'teamMembers', select: 'name email role profile' }
];

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function hasOwn(object, property) {
  return Object.prototype.hasOwnProperty.call(object, property);
}

function ensureDateOrder(startDate, deadline) {
  const start = new Date(startDate);
  const end = new Date(deadline);
  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end < start
  ) {
    throw httpError(400, 'Deadline must be on or after start date');
  }
}

async function validateActiveUser(id, role, message) {
  if (!mongoose.isValidObjectId(id)) {
    throw httpError(400, message);
  }

  const user = await User.findOne({ _id: id, role, isActive: true }).select('_id');
  if (!user) {
    throw httpError(400, message);
  }
  return user._id;
}

async function validateTeamMembers(teamMembers = []) {
  if (!Array.isArray(teamMembers)) {
    throw httpError(400, 'Team members must be an array of active developers');
  }

  const uniqueIds = [...new Set(teamMembers.map((member) => String(member)))];
  if (uniqueIds.some((id) => !mongoose.isValidObjectId(id))) {
    throw httpError(400, 'Team members must be active developers');
  }

  if (!uniqueIds.length) {
    return [];
  }

  const developers = await User.find({
    _id: { $in: uniqueIds },
    role: 'developer',
    isActive: true
  }).select('_id');

  if (developers.length !== uniqueIds.length) {
    throw httpError(400, 'Team members must be active developers');
  }

  return developers.map((developer) => developer._id);
}

async function populateProject(project) {
  return project.populate(projectPopulate);
}

function canManageProject(project, currentUser) {
  return currentUser.role === 'admin' ||
    (
      currentUser.role === 'manager' &&
      String(project.managerId) === String(currentUser._id)
    );
}

async function createProject(data, currentUser) {
  if (!['admin', 'manager'].includes(currentUser.role)) {
    throw httpError(403, 'Only admins and managers can create projects');
  }

  const managerId = currentUser.role === 'manager' ? currentUser._id : data.managerId;
  if (!managerId) {
    throw httpError(400, 'A project manager is required');
  }

  ensureDateOrder(data.startDate, data.deadline);
  const references = {
    managerId: await validateActiveUser(
      managerId,
      'manager',
      'Project manager must be an active manager'
    ),
    clientId: data.clientId
      ? await validateActiveUser(data.clientId, 'client', 'Project client must be an active client')
      : null,
    teamMembers: await validateTeamMembers(data.teamMembers || [])
  };

  const project = await Project.create({
    name: data.name,
    key: data.key,
    description: data.description,
    ...references,
    startDate: data.startDate,
    deadline: data.deadline,
    status: data.status
  });
  return populateProject(project);
}

async function getProjectsForUser(currentUser, { status } = {}) {
  const filter = {};

  if (status !== undefined && status !== '') {
    if (typeof status !== 'string' || !projectStatuses.includes(status)) {
      throw httpError(400, 'Project status is invalid');
    }
    filter.status = status;
  }

  if (currentUser.role === 'manager') {
    filter.managerId = currentUser._id;
  } else if (currentUser.role === 'developer') {
    filter.teamMembers = currentUser._id;
  } else if (currentUser.role === 'client') {
    filter.clientId = currentUser._id;
  } else if (currentUser.role !== 'admin') {
    throw httpError(403, 'Access denied for this role');
  }

  return Project.find(filter).populate(projectPopulate).sort({ createdAt: -1 });
}

async function getProjectById(projectId) {
  const project = await Project.findById(projectId).populate(projectPopulate);
  if (!project) {
    throw httpError(404, 'Project not found');
  }
  return project;
}

async function updateProject(projectId, updates, currentUser) {
  const project = await Project.findById(projectId);
  if (!project) {
    throw httpError(404, 'Project not found');
  }

  if (!canManageProject(project, currentUser)) {
    throw httpError(403, 'You cannot manage this project');
  }
  if (hasOwn(updates, 'key') && updates.key !== project.key) {
    if (project.ticketCounter > 0) {
      throw httpError(400, 'Project key cannot be changed after ticket keys are generated');
    }
    const [taskCount, bugCount] = await Promise.all([
      Task.countDocuments({ projectId: project._id }),
      Bug.countDocuments({ projectId: project._id })
    ]);
    if (taskCount > 0 || bugCount > 0) {
      throw httpError(400, 'Project key cannot be changed after tickets exist');
    }
  }

  const nextStartDate = hasOwn(updates, 'startDate') ? updates.startDate : project.startDate;
  const nextDeadline = hasOwn(updates, 'deadline') ? updates.deadline : project.deadline;
  ensureDateOrder(nextStartDate, nextDeadline);

  if (hasOwn(updates, 'managerId')) {
    project.managerId = await validateActiveUser(
      updates.managerId,
      'manager',
      'Project manager must be an active manager'
    );
  }

  if (hasOwn(updates, 'clientId')) {
    project.clientId = updates.clientId
      ? await validateActiveUser(updates.clientId, 'client', 'Project client must be an active client')
      : null;
  }

  if (hasOwn(updates, 'teamMembers')) {
    project.teamMembers = await validateTeamMembers(updates.teamMembers);
  }

  for (const field of ['name', 'key', 'description', 'startDate', 'deadline', 'status']) {
    if (hasOwn(updates, field)) {
      project[field] = updates[field];
    }
  }

  await project.save();
  return populateProject(project);
}

async function deleteProject(projectId, currentUser) {
  const project = await Project.findById(projectId);
  if (!project) {
    throw httpError(404, 'Project not found');
  }

  if (!canManageProject(project, currentUser)) {
    throw httpError(403, 'You cannot manage this project');
  }

  await Promise.all([
    Task.deleteMany({ projectId: project._id }),
    Bug.deleteMany({ projectId: project._id }),
    CodeReview.deleteMany({ projectId: project._id }),
    Release.deleteMany({ projectId: project._id }),
    Comment.deleteMany({ projectId: project._id }),
    ActivityLog.deleteMany({ projectId: project._id }),
    Notification.deleteMany({ projectId: project._id })
  ]);
  await project.deleteOne();
  return project;
}

module.exports = {
  createProject,
  getProjectsForUser,
  getProjectById,
  updateProject,
  deleteProject
};
