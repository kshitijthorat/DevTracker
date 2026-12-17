const express = require('express');

const { protect } = require('../middleware/auth.middleware');
const { validateRequest } = require('../middleware/validate.middleware');
const reviewController = require('../controllers/review.controller');
const {
  createReviewValidator,
  submitReviewDecisionValidator,
  resubmitReviewValidator,
  getReviewsValidator
} = require('../validators/review.validator');

const router = express.Router();

router.use(protect);
router.get('/', ...getReviewsValidator, validateRequest, reviewController.getReviews);
router.post('/', ...createReviewValidator, validateRequest, reviewController.createReview);
router.patch(
  '/:id/decision',
  ...submitReviewDecisionValidator,
  validateRequest,
  reviewController.submitReviewDecision
);
router.patch(
  '/:id/resubmit',
  ...resubmitReviewValidator,
  validateRequest,
  reviewController.resubmitReview
);

module.exports = router;
