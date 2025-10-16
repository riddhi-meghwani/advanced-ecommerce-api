const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Payment = require('../models/Payment');
const { sendConfirmationEmail } = require('../utils/emailJob');
const scheduleRelease = require('../utils/scheduleRelease');
const { v4: uuidv4 } = require('uuid');

exports.checkout = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product').session(session);
    if (!cart || cart.items.length === 0) return res.status(400).json({ message: 'Cart empty' });

    // reserve stock for each item atomically
    for (const it of cart.items) {
      const prod = await Product.findById(it.product._id).session(session);
      if (!prod) throw { statusCode: 404, message: `Product ${it.product._id} not found` };
      if (prod.stock - prod.reserved < it.quantity) throw { statusCode: 400, message: `Insufficient stock for ${prod.name}` };
      prod.reserved += it.quantity;
      await prod.save({ session });
    }

    // create order
    const items = cart.items.map(it => ({ product: it.product._id, quantity: it.quantity, priceAtPurchase: it.product.price }));
    const totalAmount = items.reduce((s, it) => s + it.quantity * it.priceAtPurchase, 0);

    const order = await Order.create([{ user: req.user._id, items, totalAmount }], { session });

    // clear cart
    cart.items = [];
    await cart.save({ session });

    await session.commitTransaction();
    session.endSession();

    // schedule release if unpaid after 15 minutes (demo uses scheduleRelease)
    scheduleRelease(order[0]._id);

    res.status(201).json(order[0]);
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    next(err);
  }
};

exports.pay = async (req, res, next) => {
  const { id } = req.params; // order id
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const order = await Order.findById(id).session(session);
    if (!order) throw { statusCode: 404, message: 'Order not found' };
    if (order.status !== 'PENDING_PAYMENT') throw { statusCode: 400, message: 'Order not pending payment' };

    // mock payment success
    const transactionId = uuidv4();
    const payment = await Payment.create([{ order: order._id, transactionId, amount: order.totalAmount, status: 'SUCCESS' }], { session });

    // permanently decrement stock and clear reserved
    for (const it of order.items) {
      const prod = await Product.findById(it.product).session(session);
      if (!prod) throw { statusCode: 404, message: `Product ${it.product} not found` };
      if (prod.reserved < it.quantity) throw { statusCode: 400, message: `Reserved stock inconsistency for ${prod.name}` };
      prod.reserved -= it.quantity;
      prod.stock -= it.quantity;
      if (prod.stock < 0) throw { statusCode: 400, message: `Stock negative for ${prod.name}` };
      await prod.save({ session });
    }

    order.status = 'PAID';
    await order.save({ session });

    await session.commitTransaction();
    session.endSession();

    // async email job
    sendConfirmationEmail(order).catch(err => console.error(err));

    res.json({ message: 'Payment successful', payment: payment[0], order });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    next(err);
  }
};

exports.getUserOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;
    const total = await Order.countDocuments({ user: req.user._id });
    const items = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).skip(skip).limit(Number(limit));
    res.json({ total, page: Number(page), items });
  } catch (err) { next(err); }
};

exports.getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('items.product');
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.user.toString() !== req.user._id.toString()) return res.status(403).json({ message: 'Forbidden' });
    res.json(order);
  } catch (err) { next(err); }
};
