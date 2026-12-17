const projectService = require('../services/project.service');

function forwardAsyncErrors(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res)).catch(next);
  };
}

const getProjects = forwardAsyncErrors(async (req, res) => {
  const projects = await projectService.getProjectsForUser(req.user, {
    status: req.query.status
  });
  return res.status(200).json({ success: true, count: projects.length, projects });
});

const createProject = forwardAsyncErrors(async (req, res) => {
  const project = await projectService.createProject(req.body, req.user);
  return res.status(201).json({ success: true, project });
});

const getProject = forwardAsyncErrors(async (req, res) => {
  const project = await projectService.getProjectById(req.params.id);
  return res.status(200).json({ success: true, project });
});

const updateProject = forwardAsyncErrors(async (req, res) => {
  const project = await projectService.updateProject(req.params.id, req.body, req.user);
  return res.status(200).json({ success: true, project });
});

const deleteProject = forwardAsyncErrors(async (req, res) => {
  await projectService.deleteProject(req.params.id, req.user);
  return res.status(200).json({ success: true, message: 'Project deleted successfully' });
});

module.exports = { getProjects, createProject, getProject, updateProject, deleteProject };
