// routes/friendRoutes.js
const express = require('express');
const router = express.Router();
const friendController = require('../controllers/friendController');
const { isAuthenticated } = require('../middleware/authMiddleware');

router.use(isAuthenticated);

router.get('/pending', friendController.listPending);
router.get('/list/:userId?', friendController.listFriends);
router.post('/request/:userId', friendController.sendRequest);
router.post('/accept/:userId', friendController.acceptRequest);
router.post('/reject/:userId', friendController.rejectRequest);
router.delete('/:userId', friendController.removeFriend);

module.exports = router;
