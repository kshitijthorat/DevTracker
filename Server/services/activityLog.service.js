const ActivityLog = require('../models/ActivityLog');
const Project = require('../models/Project');
const { canUserAccessProject } = require('../middleware/projectAccess.middleware');

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function logActivity({
  projectId,
  actorId,
  action,
  entityType,
  entityId,
  metadata = {}
}) {
  try {
    return await ActivityLog.create({
      projectId,
      actorId,
      action,
      entityType,
      entityId,
      metadata
    });
  } catch (error) {
    console.error('Failed to write activity log:', error);
    return null;
  }
}

async function getProjectActivityLogs(projectId, currentUser, { limit = 30 } = {}) {
  const project = await Project.findById(projectId);
  if (!project) {
    throw httpError(404, 'Project not found');
  }
  if (!canUserAccessProject(currentUser, project)) {
    throw httpError(403, 'Access denied for this project');
  }

  const parsedLimit = Number(limit);
  if (!Number.isInteger(parsedLimit) || parsedLimit < 1) {
    throw httpError(400, 'Limit must be a positive integer');
  }

  return ActivityLog.find({ projectId: project._id })
    .populate({ path: 'actorId', select: 'name role profile' })
    .sort({ createdAt: -1 })
    .limit(Math.min(parsedLimit, 100));
}

module.exports = { logActivity, getProjectActivityLogs };
