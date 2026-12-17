const express = require('express');

const { protect } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const { validateRequest } = require('../middleware/validate.middleware');
const releaseController = require('../controllers/release.controller');
const {
  createReleaseValidator,
  updateReleaseStatusValidator,
  evaluateReleaseReadinessValidator,
  getReleasesValidator
} = require('../validators/release.validator');

const router = express.Router();

router.use(protect);
router.get('/', ...getReleasesValidator, validateRequest, releaseController.getReleases);
router.post(
  '/',
  authorizeRoles('admin', 'manager'),
  ...createReleaseValidator,
  validateRequest,
  releaseController.createRelease
);
router.get(
  '/:id/readiness',
  ...evaluateReleaseReadinessValidator,
  validateRequest,
  releaseController.evaluateReleaseReadiness
);
router.patch(
  '/:id/status',
  authorizeRoles('admin', 'manager'),
  ...updateReleaseStatusValidator,
  validateRequest,
  releaseController.updateReleaseStatus
);

module.exports = router;
