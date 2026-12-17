const { body, param, query } = require('express-validator');

const reviewStatuses = ['pending', 'changes_requested', 'approved'];

const createReviewValidator = [
  body('taskId')
    .isMongoId()
    .withMessage('Task ID must be a valid MongoDB ID'),
  body('reviewerId')
    .isMongoId()
    .withMessage('Reviewer ID must be a valid MongoDB ID'),
  body('prLink')
    .trim()
    .isURL()
    .withMessage('Pull request link must be a valid URL'),
  body('summary')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Review summary must be at most 1000 characters')
];

const submitReviewDecisionValidator = [
  param('id')
    .isMongoId()
    .withMessage('Review ID must be a valid MongoDB ID'),
  body('status')
    .isIn(['approved', 'changes_requested'])
    .withMessage('Review status must be approved or changes_requested'),
  body('reviewNotes')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 1500 })
    .withMessage('Review notes must be at most 1500 characters')
];

const resubmitReviewValidator = [
  param('id')
    .isMongoId()
    .withMessage('Review ID must be a valid MongoDB ID'),
  body('prLink')
    .optional()
    .trim()
    .isURL()
    .withMessage('Pull request link must be a valid URL'),
  body('summary')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Review summary must be at most 1000 characters')
];

const getReviewsValidator = [
  query('projectId')
    .optional()
    .isMongoId()
    .withMessage('Project ID must be a valid MongoDB ID'),
  query('status')
    .optional()
    .isIn(reviewStatuses)
    .withMessage('Review status is invalid'),
  query('reviewerId')
    .optional()
    .isMongoId()
    .withMessage('Reviewer ID must be a valid MongoDB ID')
];

module.exports = {
  createReviewValidator,
  submitReviewDecisionValidator,
  resubmitReviewValidator,
  getReviewsValidator
};
