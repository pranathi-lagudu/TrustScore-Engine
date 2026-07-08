const express = require('express');
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const { recordInteraction } = require('../controllers/interactionController');

const router = express.Router();

router.post(
  '/',
  auth,
  [
    body('target_post_id').isInt({ min: 1 }).withMessage('target_post_id is required'),
    body('interaction_type')
      .isIn(['upvote', 'downvote', 'report', 'view'])
      .withMessage('interaction_type is invalid'),
  ],
  recordInteraction
);

module.exports = router;
