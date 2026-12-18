const reviewService = require('../services/review.service');

function forwardAsyncErrors(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res)).catch(next);
  };
}

const getReviews = forwardAsyncErrors(async (req, res) => {
  const reviews = await reviewService.getReviews(req.user, {
    projectId: req.query.projectId,
    status: req.query.status,
    reviewerId: req.query.reviewerId
  });
  return res.status(200).json({ success: true, count: reviews.length, reviews });
});

const createReview = forwardAsyncErrors(async (req, res) => {
  const review = await reviewService.createReview(req.body, req.user);
  return res.status(201).json({ success: true, review });
});

const submitReviewDecision = forwardAsyncErrors(async (req, res) => {
  const result = await reviewService.submitReviewDecision(
    req.params.id,
    req.body,
    req.user
  );
  return res.status(200).json({
    success: true,
    review: result.review,
    autoSync: result.autoSync
  });
});

const resubmitReview = forwardAsyncErrors(async (req, res) => {
  const review = await reviewService.resubmitReview(
    req.params.id,
    req.body,
    req.user
  );
  return res.status(200).json({ success: true, review });
});

module.exports = { getReviews, createReview, submitReviewDecision, resubmitReview };
