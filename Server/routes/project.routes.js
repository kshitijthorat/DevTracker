const express = require('express');

const { protect } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const { verifyProjectAccess } = require('../middleware/projectAccess.middleware');
const { validateRequest } = require('../middleware/validate.middleware');
const projectController = require('../controllers/project.controller');
const {
  createProjectValidator,
  updateProjectValidator
} = require('../validators/project.validator');

const router = express.Router();

router.use(protect);
router.get('/', projectController.getProjects);
router.post(
  '/',
  authorizeRoles('admin', 'manager'),
  ...createProjectValidator,
  validateRequest,
  projectController.createProject
);
router.get('/:id', verifyProjectAccess, projectController.getProject);
router.patch(
  '/:id',
  authorizeRoles('admin', 'manager'),
  verifyProjectAccess,
  ...updateProjectValidator,
  validateRequest,
  projectController.updateProject
);
router.delete(
  '/:id',
  authorizeRoles('admin', 'manager'),
  verifyProjectAccess,
  projectController.deleteProject
);

module.exports = router;
