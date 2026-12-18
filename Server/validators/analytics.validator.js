const { param, query } = require('express-validator');

const flowRange = query('range')
  .optional()
  .isIn(['30d', '90d', 'all'])
  .withMessage('Range must be 30d, 90d, or all');

const dashboardAnalyticsValidator = [flowRange];
const projectAnalyticsValidator = [
  param('projectId')
    .isMongoId()
    .withMessage('Project ID must be a valid MongoDB ID'),
  flowRange
];

module.exports = { dashboardAnalyticsValidator, projectAnalyticsValidator };
