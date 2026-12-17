const { body, param } = require('express-validator');

const roles = ['admin', 'manager', 'developer', 'client'];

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
  updateUserStatusValidator
};
