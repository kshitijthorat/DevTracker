const { body, param, query } = require('express-validator');

const severities = ['low', 'medium', 'high', 'critical'];
const bugStatuses = ['open', 'in_progress', 'resolved', 'closed'];
const allBugStatuses = [...bugStatuses, 'reopened'];

const createBugValidator = [
  body('title')
    .trim()
    .isLength({ min: 3, max: 160 })
    .withMessage('Bug title must be between 3 and 160 characters'),
  body('description')
    .trim()
    .isLength({ min: 1, max: 3000 })
    .withMessage('Bug description must be between 1 and 3000 characters'),
  body('projectId')
    .isMongoId()
    .withMessage('Project ID must be a valid MongoDB ID'),
  body('linkedTaskId')
    .optional({ values: 'null' })
    .isMongoId()
    .withMessage('Linked task ID must be a valid MongoDB ID'),
  body('assignedTo')
    .optional({ values: 'null' })
    .isMongoId()
    .withMessage('Assigned developer ID must be a valid MongoDB ID'),
  body('severity')
    .optional()
    .isIn(severities)
    .withMessage('Bug severity is invalid')
];

const updateBugValidator = [
  param('id')
    .isMongoId()
    .withMessage('Bug ID must be a valid MongoDB ID'),
  body('status')
    .optional()
    .isIn(bugStatuses)
    .withMessage('Bug status is invalid; use the reopen endpoint to reopen a bug'),
  body('severity')
    .optional()
    .isIn(severities)
    .withMessage('Bug severity is invalid'),
  body('assignedTo')
    .optional({ values: 'null' })
    .isMongoId()
    .withMessage('Assigned developer ID must be a valid MongoDB ID')
];

const reopenBugValidator = [
  param('id')
    .isMongoId()
    .withMessage('Bug ID must be a valid MongoDB ID'),
  body('reason')
    .isString()
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('A reopen reason of 1 to 500 characters is required')
];

const getBugsValidator = [
  query('projectId')
    .optional()
    .isMongoId()
    .withMessage('Project ID must be a valid MongoDB ID'),
  query('status')
    .optional()
    .isIn(allBugStatuses)
    .withMessage('Bug status is invalid'),
  query('severity')
    .optional()
    .isIn(severities)
    .withMessage('Bug severity is invalid'),
  query('reopenedOnly')
    .optional()
    .isIn(['true', 'false'])
    .withMessage('reopenedOnly must be true or false'),
  query('q')
    .optional()
    .isString()
    .isLength({ max: 100 })
    .withMessage('Search query must be at most 100 characters'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
];

module.exports = {
  createBugValidator,
  updateBugValidator,
  reopenBugValidator,
  getBugsValidator
};
