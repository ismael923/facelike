// routes/userRoutes.js
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { isAuthenticated } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.use(isAuthenticated);

router.get('/search', userController.search);
router.get('/suggestions', userController.suggestions);
router.put('/profile', userController.updateProfile);
router.post('/profile/picture', (req, res, next) => {
	upload.single('picture')(req, res, (err) => {
		if (err) return res.status(400).json({ success: false, message: err.message || 'Photo invalide.' });
		next();
	});
}, userController.uploadProfilePicture);
router.get('/:id', userController.getProfile);

module.exports = router;
