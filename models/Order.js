const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [
    {
      product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
      quantity: { type: Number },
      priceAtPurchase: { type: Number }
    }
  ],
  totalAmount: { type: Number, required: true },
  status: {
    type: String,
    enum: ['PENDING_PAYMENT','PAID','SHIPPED','DELIVERED','CANCELLED'],
    default: 'PENDING_PAYMENT'
  }
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
