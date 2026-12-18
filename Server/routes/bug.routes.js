const express = require('express');

const { protect } = require('../middleware/auth.middleware');
const { validateRequest } = require('../middleware/validate.middleware');
const bugController = require('../controllers/bug.controller');
const {
  createBugValidator,
  updateBugValidator,
  reopenBugValidator,
  getBugsValidator
} = require('../validators/bug.validator');

const router = express.Router();

router.use(protect);
router.get('/key/:ticketKey', bugController.getBugByKey);
router.get('/', ...getBugsValidator, validateRequest, bugController.getBugs);
router.post('/', ...createBugValidator, validateRequest, bugController.createBug);
router.patch('/:id', ...updateBugValidator, validateRequest, bugController.updateBug);
router.post('/:id/reopen', ...reopenBugValidator, validateRequest, bugController.reopenBug);

module.exports = router;
