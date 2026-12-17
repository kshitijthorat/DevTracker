const { body, param, query } = require('express-validator');

const releaseStatuses = ['draft', 'ready_for_review', 'approved', 'released', 'blocked'];

const createReleaseValidator = [
  body('projectId')
    .isMongoId()
    .withMessage('Project ID must be a valid MongoDB ID'),
  body('version')
    .trim()
    .isLength({ min: 1, max: 30 })
    .withMessage('Version is required and must be at most 30 characters'),
  body('title')
    .trim()
    .isLength({ min: 1, max: 140 })
    .withMessage('Release title is required and must be at most 140 characters'),
  body('releaseNotes')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 3000 })
    .withMessage('Release notes must be at most 3000 characters'),
  body('targetDate')
    .isISO8601()
    .toDate()
    .withMessage('Target date must be a valid ISO8601 date')
];

const updateReleaseStatusValidator = [
  param('id')
    .isMongoId()
    .withMessage('Release ID must be a valid MongoDB ID'),
  body('status')
    .isIn(releaseStatuses)
    .withMessage('Release status is invalid')
];

const evaluateReleaseReadinessValidator = [
  param('id')
    .isMongoId()
    .withMessage('Release ID must be a valid MongoDB ID')
];

const getReleasesValidator = [
  query('projectId')
    .optional()
    .isMongoId()
    .withMessage('Project ID must be a valid MongoDB ID'),
  query('status')
    .optional()
    .isIn(releaseStatuses)
    .withMessage('Release status is invalid')
];

module.exports = {
  createReleaseValidator,
  updateReleaseStatusValidator,
  evaluateReleaseReadinessValidator,
  getReleasesValidator
};
