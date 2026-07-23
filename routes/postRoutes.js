// routes/postRoutes.js
const express = require('express');
const router = express.Router();
const postController = require('../controllers/postController');
const { isAuthenticated } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.use(isAuthenticated);

router.get('/feed', postController.getFeed);
router.get('/trending', postController.trending);
router.get('/search', postController.search);
router.get('/user/:userId', postController.getByUser);
function handleImageUpload(req, res, next) {
	upload.single('image')(req, res, (err) => {
		if (err) return res.status(400).json({ success: false, message: err.message || 'Image invalide.' });
		next();
	});
}

router.post('/', handleImageUpload, postController.create);
router.put('/:id', handleImageUpload, postController.update);
router.post('/:id/share/:userId', postController.shareWithFriend);
router.delete('/:id', postController.remove);

module.exports = router;
