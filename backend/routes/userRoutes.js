const express = require('express');
const auth = require('../middleware/auth');
const { getOwnBehavior, getOwnHistory, getOwnPosts } = require('../controllers/userController');

const router = express.Router();

router.get('/me/behavior', auth, getOwnBehavior);
router.get('/me/history', auth, getOwnHistory);
router.get('/me/posts', auth, getOwnPosts);

module.exports = router;
