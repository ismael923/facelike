// routes/commentRoutes.js
const express = require('express');
const router = express.Router();
const commentController = require('../controllers/commentController');
const { isAuthenticated } = require('../middleware/authMiddleware');

router.use(isAuthenticated);

router.get('/post/:postId', commentController.getByPost);
router.post('/post/:postId', commentController.add);
router.delete('/:id', commentController.remove);

module.exports = router;
