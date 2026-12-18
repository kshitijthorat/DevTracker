const { body, param, query } = require('express-validator');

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
    .withMessage('Estimated hours must be between 0.5 and 200'),
  body('acceptanceCriteria')
    .optional()
    .isArray({ max: 20 })
    .withMessage('Acceptance criteria must be an array of at most 20 items'),
  body('acceptanceCriteria.*.text')
    .if(body('acceptanceCriteria').exists())
    .isString()
    .trim()
    .isLength({ min: 1, max: 300 })
    .withMessage('Each acceptance criterion must be between 1 and 300 characters')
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
    .withMessage('Estimated hours must be between 0.5 and 200'),
  body('acceptanceCriteria')
    .not()
    .exists()
    .withMessage('Use the acceptance criteria endpoints to modify criteria')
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

const getTasksValidator = [
  query('projectId')
    .optional()
    .isMongoId()
    .withMessage('Project ID must be a valid MongoDB ID'),
  query('status')
    .optional()
    .isIn(taskStatuses)
    .withMessage('Task status is invalid'),
  query('priority')
    .optional()
    .isIn(priorities)
    .withMessage('Task priority is invalid'),
  query('assignedTo')
    .optional()
    .isMongoId()
    .withMessage('Assigned user ID must be a valid MongoDB ID'),
  query('assignee')
    .optional()
    .isMongoId()
    .withMessage('Assignee ID must be a valid MongoDB ID'),
  query('q')
    .optional()
    .isString()
    .isLength({ max: 100 })
    .withMessage('Search query must be at most 100 characters'),
  ...['overdue', 'blocked', 'stalled'].map((field) =>
    query(field)
      .optional()
      .isIn(['true', 'false'])
      .withMessage(`${field} must be true or false`)
  ),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
];

const acceptanceCriterionParams = [
  param('id')
    .isMongoId()
    .withMessage('Task ID must be a valid MongoDB ID')
];
const addAcceptanceCriterionValidator = [
  ...acceptanceCriterionParams,
  body('text')
    .isString()
    .trim()
    .isLength({ min: 1, max: 300 })
    .withMessage('Acceptance criterion must be between 1 and 300 characters')
];
const updateAcceptanceCriterionValidator = [
  ...acceptanceCriterionParams,
  param('criterionId')
    .isMongoId()
    .withMessage('Criterion ID must be a valid MongoDB ID'),
  body('text')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 1, max: 300 })
    .withMessage('Acceptance criterion must be between 1 and 300 characters'),
  body('completed')
    .optional()
    .isBoolean()
    .withMessage('completed must be a boolean'),
  body().custom((value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value) ||
        (!Object.prototype.hasOwnProperty.call(value, 'text') &&
          !Object.prototype.hasOwnProperty.call(value, 'completed'))) {
      throw new Error('Provide text or completed to update an acceptance criterion');
    }
    return true;
  })
];
const deleteAcceptanceCriterionValidator = [
  ...acceptanceCriterionParams,
  param('criterionId')
    .isMongoId()
    .withMessage('Criterion ID must be a valid MongoDB ID')
];

module.exports = {
  createTaskValidator,
  updateTaskValidator,
  updateTaskStatusValidator,
  blockTaskValidator,
  getTasksValidator,
  addAcceptanceCriterionValidator,
  updateAcceptanceCriterionValidator,
  deleteAcceptanceCriterionValidator
};
