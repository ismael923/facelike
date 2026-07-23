const express = require('express');
const router = express.Router();
const marketplaceController = require('../controllers/marketplaceController');
const upload = require('../middleware/uploadMiddleware');

router.get('/listings', marketplaceController.list);
router.post('/listings', upload.single('image'), marketplaceController.create);
router.post('/listings/:id/buy', marketplaceController.buy);

module.exports = router;
