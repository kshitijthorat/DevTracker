const Bug = require('../models/Bug');
const Comment = require('../models/Comment');
const Project = require('../models/Project');
const Release = require('../models/Release');
const Task = require('../models/Task');
const { canUserAccessProject } = require('../middleware/projectAccess.middleware');

const entityModels = { task: Task, bug: Bug, release: Release };

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function verifyCommentTarget({ projectId, entityType, entityId }, currentUser) {
  const project = await Project.findById(projectId);
  if (!project) {
    throw httpError(404, 'Project not found');
  }
  if (!canUserAccessProject(currentUser, project)) {
    throw httpError(403, 'Access denied for this project');
  }

  const Entity = entityModels[entityType];
  if (!Entity) {
    throw httpError(400, 'Comment entity type is invalid');
  }

  const entity = await Entity.findById(entityId).select('projectId');
  if (!entity || String(entity.projectId) !== String(project._id)) {
    throw httpError(404, 'Comment target not found in this project');
  }
  return project;
}

async function addComment({ projectId, entityType, entityId, body }, currentUser) {
  if (typeof body !== 'string' || !body.trim() || body.trim().length > 2000) {
    throw httpError(400, 'Comment must contain 1 to 2000 characters');
  }

  const project = await verifyCommentTarget(
    { projectId, entityType, entityId },
    currentUser
  );
  return Comment.create({
    projectId: project._id,
    entityType,
    entityId,
    authorId: currentUser._id,
    body: body.trim()
  });
}

async function getComments({ projectId, entityType, entityId }, currentUser) {
  await verifyCommentTarget({ projectId, entityType, entityId }, currentUser);
  return Comment.find({ projectId, entityType, entityId })
    .populate({ path: 'authorId', select: 'name email role profile' })
    .sort({ createdAt: 1 });
}

module.exports = { addComment, getComments };
