// routes/likeRoutes.js
const express = require('express');
const router = express.Router();
const likeController = require('../controllers/likeController');
const { isAuthenticated } = require('../middleware/authMiddleware');

router.use(isAuthenticated);

router.post('/post/:postId/react', likeController.react);
router.get('/post/:postId/summary', likeController.summary);

module.exports = router;
