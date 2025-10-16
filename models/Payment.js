const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  transactionId: { type: String },
  amount: { type: Number },
  status: { type: String, enum: ['SUCCESS','FAILED'] }
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);
