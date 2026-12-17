const Project = require('../models/Project');

function idString(value) {
  return String(value && value._id ? value._id : value);
}

function canUserAccessProject(user, project) {
  if (!user || !project) {
    return false;
  }

  if (user.role === 'admin') {
    return true;
  }

  if (
    user.role === 'manager' &&
    project.managerId &&
    idString(project.managerId) === idString(user._id)
  ) {
    return true;
  }

  if (
    user.role === 'developer' &&
    project.teamMembers?.some((member) => idString(member) === idString(user._id))
  ) {
    return true;
  }

  return Boolean(
    user.role === 'client' &&
    project.clientId &&
    idString(project.clientId) === idString(user._id)
  );
}

async function verifyProjectAccess(req, res, next) {
  const projectId = req.params.projectId || req.params.id || req.body.projectId;

  try {
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    if (!canUserAccessProject(req.user, project)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied for this project'
      });
    }

    req.project = project;
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = { canUserAccessProject, verifyProjectAccess };
