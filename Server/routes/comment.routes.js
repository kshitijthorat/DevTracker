const express = require('express');

const { protect } = require('../middleware/auth.middleware');
const { validateRequest } = require('../middleware/validate.middleware');
const commentController = require('../controllers/comment.controller');
const {
  addCommentValidator,
  getCommentsValidator
} = require('../validators/comment.validator');

const router = express.Router();

router.use(protect);
router.get('/', ...getCommentsValidator, validateRequest, commentController.getComments);
router.post('/', ...addCommentValidator, validateRequest, commentController.addComment);

module.exports = router;
