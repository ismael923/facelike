// routes/friendGroupRoutes.js
const express = require('express');
const router = express.Router();
const friendGroupController = require('../controllers/friendGroupController');
const { isAuthenticated } = require('../middleware/authMiddleware');

router.use(isAuthenticated);

router.get('/', friendGroupController.list);
router.post('/', friendGroupController.create);
router.put('/:id', friendGroupController.rename);
router.delete('/:id', friendGroupController.remove);
router.get('/:id/members', friendGroupController.getMembers);
router.post('/:id/members/:friendId', friendGroupController.addMember);
router.delete('/:id/members/:friendId', friendGroupController.removeMember);

module.exports = router;
