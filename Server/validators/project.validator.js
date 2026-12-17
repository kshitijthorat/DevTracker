const { body, param } = require('express-validator');

const projectStatuses = ['planning', 'active', 'on_hold', 'completed', 'cancelled'];
const projectKeyPattern = /^[A-Za-z0-9]{2,8}$/;

function projectFields(required) {
  return [
    body('name', 'Project name must be between 3 and 120 characters')
      .if((value) => required || value !== undefined)
      .trim()
      .isLength({ min: 3, max: 120 }),
    body('key', 'Project key must be 2-8 alphanumeric characters')
      .if((value) => required || value !== undefined)
      .trim()
      .matches(projectKeyPattern),
    body('description', 'Description is required')
      .if((value) => required || value !== undefined)
      .trim()
      .notEmpty()
      .isLength({ max: 2000 }),
    body('startDate', 'Start date must be a valid ISO8601 date')
      .if((value) => required || value !== undefined)
      .isISO8601()
      .toDate(),
    body('deadline', 'Deadline must be a valid ISO8601 date')
      .if((value) => required || value !== undefined)
      .isISO8601()
      .toDate(),
    body('managerId')
      .optional()
      .isMongoId()
      .withMessage('Manager ID must be a valid MongoDB ID'),
    body('clientId')
      .optional({ values: 'null' })
      .isMongoId()
      .withMessage('Client ID must be a valid MongoDB ID'),
    body('teamMembers')
      .optional()
      .isArray()
      .withMessage('Team members must be an array'),
    body('teamMembers.*')
      .isMongoId()
      .withMessage('Each team member must be a valid MongoDB ID'),
    body('status')
      .optional()
      .isIn(projectStatuses)
      .withMessage('Project status is invalid')
  ];
}

const createProjectValidator = projectFields(true);

const updateProjectValidator = [
  param('id')
    .isMongoId()
    .withMessage('Project ID must be a valid MongoDB ID'),
  ...projectFields(false)
];

module.exports = { createProjectValidator, updateProjectValidator };
