const { body, param } = require('express-validator');

const priorities = ['low', 'medium', 'high', 'critical'];
const taskStatuses = ['todo', 'in_progress', 'in_review', 'done'];

const createTaskValidator = [
  body('title')
    .trim()
    .isLength({ min: 3, max: 160 })
    .withMessage('Task title must be between 3 and 160 characters'),
  body('description')
    .optional()
    .isString()
    .isLength({ max: 3000 })
    .withMessage('Task description must be at most 3000 characters'),
  body('projectId')
    .isMongoId()
    .withMessage('Project ID must be a valid MongoDB ID'),
  body('dueDate')
    .isISO8601()
    .toDate()
    .withMessage('Due date must be a valid ISO8601 date'),
  body('assignedTo')
    .optional({ values: 'null' })
    .isMongoId()
    .withMessage('Assigned developer ID must be a valid MongoDB ID'),
  body('priority')
    .optional()
    .isIn(priorities)
    .withMessage('Task priority is invalid'),
  body('status')
    .optional()
    .isIn(taskStatuses)
    .withMessage('Task status is invalid'),
  body('estimatedHours')
    .optional()
    .isFloat({ min: 0.5, max: 200 })
    .toFloat()
    .withMessage('Estimated hours must be between 0.5 and 200')
];

const updateTaskValidator = [
  param('id')
    .isMongoId()
    .withMessage('Task ID must be a valid MongoDB ID'),
  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 160 })
    .withMessage('Task title must be between 3 and 160 characters'),
  body('description')
    .optional()
    .isString()
    .isLength({ max: 3000 })
    .withMessage('Task description must be at most 3000 characters'),
  body('dueDate')
    .optional()
    .isISO8601()
    .toDate()
    .withMessage('Due date must be a valid ISO8601 date'),
  body('assignedTo')
    .optional({ values: 'null' })
    .isMongoId()
    .withMessage('Assigned developer ID must be a valid MongoDB ID'),
  body('priority')
    .optional()
    .isIn(priorities)
    .withMessage('Task priority is invalid'),
  body('status')
    .optional()
    .isIn(taskStatuses)
    .withMessage('Task status is invalid'),
  body('estimatedHours')
    .optional()
    .isFloat({ min: 0.5, max: 200 })
    .toFloat()
    .withMessage('Estimated hours must be between 0.5 and 200')
];

const updateTaskStatusValidator = [
  param('id')
    .isMongoId()
    .withMessage('Task ID must be a valid MongoDB ID'),
  body('status')
    .isIn(taskStatuses)
    .withMessage('Task status is invalid')
];

const blockTaskValidator = [
  param('id')
    .isMongoId()
    .withMessage('Task ID must be a valid MongoDB ID'),
  body('isBlocked')
    .isBoolean()
    .withMessage('isBlocked must be a boolean'),
  body('reason')
    .optional({ values: 'undefined' })
    .isString()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Blocker reason must be at most 500 characters')
];

module.exports = {
  createTaskValidator,
  updateTaskValidator,
  updateTaskStatusValidator,
  blockTaskValidator
};
