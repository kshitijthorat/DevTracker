const express = require('express');

const { protect } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const { validateRequest } = require('../middleware/validate.middleware');
const taskController = require('../controllers/task.controller');
const {
  createTaskValidator,
  updateTaskValidator,
  updateTaskStatusValidator,
  blockTaskValidator,
  getTasksValidator,
  addAcceptanceCriterionValidator,
  updateAcceptanceCriterionValidator,
  deleteAcceptanceCriterionValidator
} = require('../validators/task.validator');

const router = express.Router();

router.use(protect);
router.get('/my-tasks', taskController.getMyTasks);
router.get('/key/:ticketKey', taskController.getTaskByKey);
router.get('/', ...getTasksValidator, validateRequest, taskController.getTasks);
router.post(
  '/',
  authorizeRoles('admin', 'manager'),
  ...createTaskValidator,
  validateRequest,
  taskController.createTask
);
router.get('/:id', taskController.getTask);
router.post(
  '/:id/criteria',
  ...addAcceptanceCriterionValidator,
  validateRequest,
  taskController.addAcceptanceCriterion
);
router.patch(
  '/:id/criteria/:criterionId',
  ...updateAcceptanceCriterionValidator,
  validateRequest,
  taskController.updateAcceptanceCriterion
);
router.delete(
  '/:id/criteria/:criterionId',
  ...deleteAcceptanceCriterionValidator,
  validateRequest,
  taskController.deleteAcceptanceCriterion
);
router.patch(
  '/:id/block',
  ...blockTaskValidator,
  validateRequest,
  taskController.setTaskBlocked
);
router.patch(
  '/:id',
  authorizeRoles('admin', 'manager'),
  ...updateTaskValidator,
  validateRequest,
  taskController.updateTask
);
router.patch(
  '/:id/status',
  authorizeRoles('admin', 'manager', 'developer'),
  ...updateTaskStatusValidator,
  validateRequest,
  taskController.updateTaskStatus
);

module.exports = router;
