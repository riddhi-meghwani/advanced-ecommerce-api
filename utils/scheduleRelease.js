const Order = require('../models/Order');
const Product = require('../models/Product');

const scheduleRelease = (orderId, ms = 15 * 60 * 1000) => {
  setTimeout(async () => {
    try {
      const order = await Order.findById(orderId);
      if (!order) return;
      if (order.status === 'PENDING_PAYMENT') {
        // release stock
        for (const it of order.items) {
          await Product.findByIdAndUpdate(it.product, { $inc: { reserved: -it.quantity } });
        }
        order.status = 'CANCELLED';
        await order.save();
        console.log(`Order ${orderId} cancelled due to unpaid.`);
      }
    } catch (err) { console.error(err); }
  }, ms);
};

module.exports = scheduleRelease;
