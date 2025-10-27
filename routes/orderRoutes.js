const express = require('express');
const router = express.Router();
const { protect, blockAdminForUsers } = require('../middlewares/authMiddleware');
const { checkout, pay, getUserOrders, getOrderById } = require('../controllers/orderController');

router.use(protect, blockAdminForUsers);
router.post('/checkout', checkout);
router.post('/:id/pay', pay);
router.get('/', getUserOrders);
router.get('/:id', getOrderById);

module.exports = router;
