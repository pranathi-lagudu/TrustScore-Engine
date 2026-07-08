const express = require('express');
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const adminOnly = require('../middleware/adminOnly');
const { getTopics, createTopic } = require('../controllers/topicController');

const router = express.Router();

router.get('/', getTopics);
router.post(
  '/',
  auth,
  adminOnly,
  [body('topic_name').trim().notEmpty().withMessage('topic_name is required')],
  createTopic
);

module.exports = router;
