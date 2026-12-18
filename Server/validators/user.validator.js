const { body, param } = require('express-validator');

const roles = ['admin', 'manager', 'developer', 'client'];
const onboardingTourIds = [
  'welcome-admin',
  'welcome-manager',
  'welcome-developer',
  'welcome-client',
  'project-workspace',
  'analytics'
];

const updateMyOnboardingValidator = [
  body()
    .isObject()
    .withMessage('Onboarding updates must be an object'),
  body().custom((_, { req }) => {
    const allowedFields = new Set([
      'completeTour',
      'dismissTour',
      'resetTours',
      'checklistDismissed',
      'helpHintsEnabled'
    ]);
    const unsupportedField = Object.keys(req.body || {}).find(
      (field) => !allowedFields.has(field)
    );
    if (unsupportedField) {
      throw new Error(`${unsupportedField} is not an allowed onboarding field`);
    }

    const { completeTour, dismissTour, resetTours } = req.body;
    if (resetTours === true && (completeTour || dismissTour)) {
      throw new Error('resetTours cannot be combined with tour updates');
    }
    if (completeTour && completeTour === dismissTour) {
      throw new Error('A tour cannot be completed and dismissed in the same request');
    }
    return true;
  }),
  body('completeTour')
    .optional()
    .isString()
    .isIn(onboardingTourIds)
    .withMessage('completeTour must be a supported tour ID'),
  body('dismissTour')
    .optional()
    .isString()
    .isIn(onboardingTourIds)
    .withMessage('dismissTour must be a supported tour ID'),
  body('resetTours')
    .optional()
    .isBoolean({ strict: true })
    .withMessage('resetTours must be a boolean'),
  body('checklistDismissed')
    .optional()
    .isBoolean({ strict: true })
    .withMessage('checklistDismissed must be a boolean'),
  body('helpHintsEnabled')
    .optional()
    .isBoolean({ strict: true })
    .withMessage('helpHintsEnabled must be a boolean')
];

const createUserValidator = [
  body('name')
    .trim()
    .isLength({ min: 2 })
    .withMessage('Name must be at least 2 characters'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isString()
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('role')
    .isIn(roles)
    .withMessage('Role is required and must be valid'),
  body('profile')
    .optional()
    .isObject()
    .withMessage('Profile must be an object')
];

const updateUserValidator = [
  param('id')
    .isMongoId()
    .withMessage('User ID must be a valid MongoDB ID'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters'),
  body('role')
    .optional()
    .isIn(roles)
    .withMessage('Role is invalid'),
  body('profile')
    .optional()
    .isObject()
    .withMessage('Profile must be an object')
];

const updateUserStatusValidator = [
  param('id')
    .isMongoId()
    .withMessage('User ID must be a valid MongoDB ID'),
  body('isActive')
    .isBoolean()
    .withMessage('isActive must be a boolean')
];

module.exports = {
  createUserValidator,
  updateUserValidator,
  updateUserStatusValidator,
  updateMyOnboardingValidator
};
