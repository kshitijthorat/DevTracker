const { body, param, query } = require('express-validator');

const entityTypes = ['task', 'bug', 'release'];

const addCommentValidator = [
  body('projectId')
    .isMongoId()
    .withMessage('Project ID must be a valid MongoDB ID'),
  body('entityType')
    .isIn(entityTypes)
    .withMessage('Comment entity type is invalid'),
  body('entityId')
    .isMongoId()
    .withMessage('Entity ID must be a valid MongoDB ID'),
  body('body')
    .isString()
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Comment must contain 1 to 2000 characters')
];

const getCommentsValidator = [
  query('projectId')
    .isMongoId()
    .withMessage('Project ID must be a valid MongoDB ID'),
  query('entityType')
    .isIn(entityTypes)
    .withMessage('Comment entity type is invalid'),
  query('entityId')
    .isMongoId()
    .withMessage('Entity ID must be a valid MongoDB ID')
];

const getActivityLogsValidator = [
  param('projectId')
    .isMongoId()
    .withMessage('Project ID must be a valid MongoDB ID'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .toInt()
    .withMessage('Limit must be an integer between 1 and 100')
];

module.exports = {
  addCommentValidator,
  getCommentsValidator,
  getActivityLogsValidator
};
