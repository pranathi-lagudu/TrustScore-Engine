const express = require('express');
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const { getAllPosts, getPostById, createPost, getPostsByTopic } = require('../controllers/postController');

const router = express.Router();

router.get('/', getAllPosts);
router.get('/topic/:id', getPostsByTopic);
router.get('/:id', getPostById);
router.post(
  '/',
  auth,
  [
    body('content').trim().isLength({ min: 1, max: 5000 }).withMessage('Content is required'),
    body('topic_id').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('topic_id must be valid'),
  ],
  createPost
);

module.exports = router;
