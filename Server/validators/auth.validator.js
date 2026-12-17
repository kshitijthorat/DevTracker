const { body } = require('express-validator');

const registrationRoles = ['manager', 'developer', 'client'];

const registerValidator = [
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
    .optional()
    .isIn(registrationRoles)
    .withMessage('Role is invalid'),
  body('profile')
    .optional()
    .isObject()
    .withMessage('Profile must be an object')
];

const loginValidator = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

module.exports = { registerValidator, loginValidator };
