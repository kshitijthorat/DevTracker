const Bug = require('../models/Bug');
const CodeReview = require('../models/CodeReview');
const Project = require('../models/Project');
const Release = require('../models/Release');
const Task = require('../models/Task');
const { canUserAccessProject } = require('../middleware/projectAccess.middleware');
const { logActivity } = require('./activityLog.service');

const releaseStatuses = ['draft', 'ready_for_review', 'approved', 'released', 'blocked'];

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function idsEqual(left, right) {
  return Boolean(left && right && String(left._id || left) === String(right._id || right));
}

function canManageRelease(project, currentUser) {
  return currentUser.role === 'admin' ||
    (
      currentUser.role === 'manager' &&
      idsEqual(project.managerId, currentUser._id)
    );
}

async function getProjectForRelease(release) {
  const project = await Project.findById(release.projectId);
  if (!project) {
    throw httpError(404, 'Project not found');
  }
  return project;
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

async function computeReadinessSnapshot(projectId) {
  const openStatuses = { $in: ['open', 'in_progress', 'reopened'] };
  const [openCriticalBugs, openHighBugs, incompleteTasks, pendingReviews] = await Promise.all([
    Bug.countDocuments({ projectId, status: openStatuses, severity: 'critical' }),
    Bug.countDocuments({ projectId, status: openStatuses, severity: 'high' }),
    Task.countDocuments({ projectId, status: { $ne: 'done' } }),
    CodeReview.countDocuments({ projectId, status: { $ne: 'approved' } })
  ]);

  return {
    openCriticalBugs,
    openHighBugs,
    incompleteTasks,
    pendingReviews,
    isReady: openCriticalBugs === 0 && incompleteTasks === 0 && pendingReviews === 0
  };
}

async function createRelease(data, currentUser) {
  const project = await Project.findById(data.projectId);
  if (!project) {
    throw httpError(404, 'Project not found');
  }
  if (!canUserAccessProject(currentUser, project)) {
    throw httpError(403, 'Access denied for this project');
  }
  if (!canManageRelease(project, currentUser)) {
    throw httpError(403, 'You cannot create releases for this project');
  }

  const release = await Release.create({
    projectId: project._id,
    version: data.version,
    title: data.title,
    releaseNotes: data.releaseNotes,
    targetDate: data.targetDate
  });
  return release.populate({ path: 'projectId', select: 'name key' });
}

async function getReleases(currentUser, { projectId, status } = {}) {
  if (
    status !== undefined &&
    status !== '' &&
    !releaseStatuses.includes(status)
  ) {
    throw httpError(400, 'Release status is invalid');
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

  return Release.find(filter)
    .populate({ path: 'projectId', select: 'name key' })
    .populate({ path: 'approvedBy', select: 'name email role' })
    .sort({ createdAt: -1 });
}

async function evaluateReleaseReadiness(releaseId, currentUser) {
  const release = await Release.findById(releaseId);
  if (!release) {
    throw httpError(404, 'Release not found');
  }
  const project = await getProjectForRelease(release);
  if (!canUserAccessProject(currentUser, project)) {
    throw httpError(403, 'Access denied for this project');
  }

  release.readinessSnapshot = await computeReadinessSnapshot(project._id);
  await release.save();
  return release.populate({ path: 'projectId', select: 'name key' });
}

async function updateReleaseStatus(releaseId, status, currentUser) {
  if (!releaseStatuses.includes(status)) {
    throw httpError(400, 'Release status is invalid');
  }

  const release = await Release.findById(releaseId);
  if (!release) {
    throw httpError(404, 'Release not found');
  }
  const project = await getProjectForRelease(release);
  if (!canManageRelease(project, currentUser)) {
    throw httpError(403, 'You cannot update releases for this project');
  }

  release.readinessSnapshot = await computeReadinessSnapshot(project._id);
  release.status = status;
  if (status === 'approved' || status === 'released') {
    release.approvedBy = currentUser._id;
  }
  if (status === 'released') {
    release.releasedAt = new Date();
  }
  await release.save();

  await logActivity({
    projectId: project._id,
    actorId: currentUser._id,
    action: 'release_status_updated',
    entityType: 'release',
    entityId: release._id,
    metadata: { status, readinessSnapshot: release.readinessSnapshot }
  });
  return release.populate({ path: 'projectId', select: 'name key' });
}

module.exports = {
  computeReadinessSnapshot,
  createRelease,
  getReleases,
  evaluateReleaseReadiness,
  updateReleaseStatus
};
