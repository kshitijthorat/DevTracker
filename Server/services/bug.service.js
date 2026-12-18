const mongoose = require('mongoose');
const Bug = require('../models/Bug');
const Project = require('../models/Project');
const Task = require('../models/Task');
const { canUserAccessProject } = require('../middleware/projectAccess.middleware');
const { logActivity } = require('./activityLog.service');
const { notify } = require('./notification.service');
const { generateProjectTicketKey } = require('../utils/ticketKey.util');

const bugStatuses = ['open', 'in_progress', 'resolved', 'closed', 'reopened'];
const editableBugStatuses = ['open', 'in_progress', 'resolved', 'closed'];
const bugSeverities = ['low', 'medium', 'high', 'critical'];
const bugPopulate = [
  { path: 'projectId', select: 'name key' },
  { path: 'reportedBy', select: 'name email role profile' },
  { path: 'assignedTo', select: 'name email role profile' }
  , { path: 'linkedTaskId', select: 'title ticketKey status' }
];

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function idsEqual(left, right) {
  return Boolean(left && right && String(left._id || left) === String(right._id || right));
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

async function getProjectForBug(bug) {
  const project = await Project.findById(bug.projectId);
  if (!project) {
    throw httpError(404, 'Project not found');
  }
  return project;
}

function ensureBugAssignee(project, assignedTo) {
  if (
    assignedTo != null &&
    !project.teamMembers.some((member) => idsEqual(member, assignedTo))
  ) {
    throw httpError(400, 'Assigned developer must be a member of this project');
  }
}

async function createBug(data, currentUser) {
  const project = await Project.findById(data.projectId);
  if (!project) {
    throw httpError(404, 'Project not found');
  }
  if (!canUserAccessProject(currentUser, project)) {
    throw httpError(403, 'Access denied for this project');
  }
  ensureBugAssignee(project, data.assignedTo);

  if (data.linkedTaskId) {
    const linkedTask = await Task.findById(data.linkedTaskId);
    if (!linkedTask) {
      throw httpError(404, 'Linked task not found');
    }
    if (!idsEqual(linkedTask.projectId, project._id)) {
      throw httpError(400, 'Linked task must belong to this project');
    }
  }

  const ticket = await generateProjectTicketKey(project._id);
  const bug = await Bug.create({
    title: data.title,
    description: data.description,
    projectId: project._id,
    linkedTaskId: data.linkedTaskId || null,
    reportedBy: currentUser._id,
    assignedTo: data.assignedTo || null,
    severity: data.severity,
    ticketNumber: ticket.ticketNumber,
    ticketKey: ticket.ticketKey
  });

  await logActivity({
    projectId: project._id,
    actorId: currentUser._id,
    action: 'bug_reported',
    entityType: 'bug',
    entityId: bug._id,
    metadata: { title: bug.title, severity: bug.severity }
  });
  notify({
    recipientIds: bug.assignedTo ? [bug.assignedTo] : [project.managerId],
    actorId: currentUser._id,
    type: 'bug_reported',
    message: `${bug.ticketKey} was reported: ${bug.title}`,
    entityType: 'bug',
    entityId: bug._id,
    projectId: project._id,
    ticketKey: bug.ticketKey
  });

  return bug.populate(bugPopulate);
}

async function getBugs(currentUser, {
  projectId,
  status,
  severity,
  reopenedOnly,
  q,
  page,
  limit
} = {}) {
  if (status !== undefined && status !== '' && !bugStatuses.includes(status)) {
    throw httpError(400, 'Bug status is invalid');
  }
  if (severity !== undefined && severity !== '' && !bugSeverities.includes(severity)) {
    throw httpError(400, 'Bug severity is invalid');
  }
  if (q !== undefined && (typeof q !== 'string' || q.length > 100)) {
    throw httpError(400, 'Search query must be a string of at most 100 characters');
  }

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
  if (severity) {
    filter.severity = severity;
  }
  if (reopenedOnly === 'true') {
    filter.reopenCount = { $gt: 0 };
  }
  const search = typeof q === 'string' ? q.trim() : '';
  if (search) {
    const escaped = escapeRegExp(search);
    filter.$or = [
      { ticketKey: { $regex: `^${escaped}`, $options: 'i' } },
      { title: { $regex: escaped, $options: 'i' } }
    ];
  }

  const paginated = page !== undefined || limit !== undefined;
  const currentPage = page === undefined ? 1 : Number(page);
  const pageSize = limit === undefined ? 25 : Number(limit);
  if (
    !Number.isInteger(currentPage) || currentPage < 1 ||
    !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100
  ) {
    throw httpError(400, 'Page must be positive and limit must be between 1 and 100');
  }

  const total = await Bug.countDocuments(filter);
  let bugQuery = Bug.find(filter).populate(bugPopulate).sort({ createdAt: -1, _id: -1 });
  if (paginated) {
    bugQuery = bugQuery.skip((currentPage - 1) * pageSize).limit(pageSize);
  }
  return { bugs: await bugQuery, total };
}

async function updateBug(bugId, updates, currentUser) {
  const bug = await Bug.findById(bugId);
  if (!bug) {
    throw httpError(404, 'Bug not found');
  }

  const project = await getProjectForBug(bug);
  if (!canUserAccessProject(currentUser, project)) {
    throw httpError(403, 'Access denied for this bug');
  }

  const canUpdate = currentUser.role === 'admin' ||
    (currentUser.role === 'manager' && idsEqual(project.managerId, currentUser._id)) ||
    (currentUser.role === 'developer' && idsEqual(bug.assignedTo, currentUser._id));
  if (!canUpdate) {
    throw httpError(403, 'You cannot update this bug');
  }

  if (Object.prototype.hasOwnProperty.call(updates, 'status')) {
    if (!editableBugStatuses.includes(updates.status)) {
      throw httpError(400, 'Bug status is invalid; use the reopen endpoint to reopen a bug');
    }
    if (updates.status !== bug.status) {
      bug.status = updates.status;
      bug.resolvedAt = ['resolved', 'closed'].includes(updates.status) ? new Date() : null;
    }
  }

  if (Object.prototype.hasOwnProperty.call(updates, 'severity')) {
    if (!bugSeverities.includes(updates.severity)) {
      throw httpError(400, 'Bug severity is invalid');
    }
    bug.severity = updates.severity;
  }

  const previousAssignee = bug.assignedTo;
  if (Object.prototype.hasOwnProperty.call(updates, 'assignedTo')) {
    ensureBugAssignee(project, updates.assignedTo);
    bug.assignedTo = updates.assignedTo || null;
  }

  await bug.save();
  await logActivity({
    projectId: project._id,
    actorId: currentUser._id,
    action: 'bug_updated',
    entityType: 'bug',
    entityId: bug._id,
    metadata: { status: bug.status, severity: bug.severity }
  });
  if (bug.assignedTo && !idsEqual(previousAssignee, bug.assignedTo)) {
    notify({
      recipientIds: [bug.assignedTo],
      actorId: currentUser._id,
      type: 'bug_assigned',
      message: `${bug.ticketKey} was assigned to you: ${bug.title}`,
      entityType: 'bug',
      entityId: bug._id,
      projectId: project._id,
      ticketKey: bug.ticketKey
    });
  }
  return bug.populate(bugPopulate);
}

async function reopenBug(bugId, reason, currentUser) {
  const bug = await Bug.findById(bugId);
  if (!bug) {
    throw httpError(404, 'Bug not found');
  }

  const project = await getProjectForBug(bug);
  if (!canUserAccessProject(currentUser, project)) {
    throw httpError(403, 'Access denied for this bug');
  }
  if (!['resolved', 'closed'].includes(bug.status)) {
    throw httpError(400, 'Only resolved or closed bugs can be reopened');
  }
  if (typeof reason !== 'string' || !reason.trim() || reason.trim().length > 500) {
    throw httpError(400, 'A reopen reason of at most 500 characters is required');
  }

  const reopenedBug = await Bug.findByIdAndUpdate(
    bugId,
    {
      $set: { status: 'reopened', resolvedAt: null },
      $inc: { reopenCount: 1 },
      $push: {
        reopenHistory: {
          reopenedBy: currentUser._id,
          reason: reason.trim(),
          reopenedAt: new Date()
        }
      }
    },
    { new: true }
  );
  if (!reopenedBug) {
    throw httpError(404, 'Bug not found');
  }

  await logActivity({
    projectId: project._id,
    actorId: currentUser._id,
    action: 'bug_reopened',
    entityType: 'bug',
    entityId: reopenedBug._id,
    metadata: { reason: reason.trim(), reopenCount: reopenedBug.reopenCount }
  });
  notify({
    recipientIds: [reopenedBug.assignedTo, project.managerId],
    actorId: currentUser._id,
    type: 'bug_reopened',
    message: `${reopenedBug.ticketKey} was reopened: ${reopenedBug.title}`,
    entityType: 'bug',
    entityId: reopenedBug._id,
    projectId: project._id,
    ticketKey: reopenedBug.ticketKey
  });
  return reopenedBug.populate(bugPopulate);
}

async function getBugByKey(ticketKey, currentUser) {
  if (typeof ticketKey !== 'string' || !ticketKey.trim()) {
    throw httpError(400, 'Ticket key is required');
  }
  const bug = await Bug.findOne({ ticketKey: ticketKey.trim().toUpperCase() });
  if (!bug) throw httpError(404, 'Bug not found');
  const project = await getProjectForBug(bug);
  if (!canUserAccessProject(currentUser, project)) {
    throw httpError(403, 'Access denied for this bug');
  }
  return bug.populate(bugPopulate);
}

module.exports = { createBug, getBugs, updateBug, reopenBug, getBugByKey };
