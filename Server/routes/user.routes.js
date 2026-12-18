const express = require('express');

const { protect } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const { validateRequest } = require('../middleware/validate.middleware');
const userController = require('../controllers/user.controller');
const {
  createUserValidator,
  updateUserValidator,
  updateUserStatusValidator,
  updateMyOnboardingValidator
} = require('../validators/user.validator');

const router = express.Router();

router.use(protect);
router.patch(
  '/me/onboarding',
  ...updateMyOnboardingValidator,
  validateRequest,
  userController.updateMyOnboarding
);
router.get('/', authorizeRoles('admin', 'manager'), userController.getUsers);
router.get('/:id', authorizeRoles('admin'), userController.getUser);
router.post(
  '/',
  authorizeRoles('admin'),
  ...createUserValidator,
  validateRequest,
  userController.createUser
);
router.patch(
  '/:id',
  authorizeRoles('admin'),
  ...updateUserValidator,
  validateRequest,
  userController.updateUser
);
router.patch(
  '/:id/status',
  authorizeRoles('admin'),
  ...updateUserStatusValidator,
  validateRequest,
  userController.toggleUserStatus
);

module.exports = router;
