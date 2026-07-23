// routes/messageRoutes.js
const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const { isAuthenticated } = require('../middleware/authMiddleware');

router.use(isAuthenticated);

router.get('/conversations', messageController.listConversations);
router.get('/:userId', messageController.getConversation);
router.post('/:userId', messageController.send);

module.exports = router;
