const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const { getCart, addOrUpdateItem, removeItem } = require('../controllers/cartController');

router.use(protect);
router.get('/', getCart);
router.post('/items', addOrUpdateItem);
router.delete('/items/:productId', removeItem);

module.exports = router;
