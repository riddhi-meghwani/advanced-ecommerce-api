const Product = require('../models/Product');

exports.createProduct = async (req, res, next) => {
  try {
    const p = await Product.create(req.body);
    res.status(201).json(p);
  } catch (err) { next(err); }
};

exports.updateProduct = async (req, res, next) => {
  try {
    const p = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(p);
  } catch (err) { next(err); }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) { next(err); }
};

exports.getProducts = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, sortBy = 'createdAt', order = 'desc', q } = req.query;
    const skip = (page - 1) * limit;
    const filter = {};
    if (q) filter.name = { $regex: q, $options: 'i' };
    const sort = { [sortBy]: order === 'asc' ? 1 : -1 };
    const total = await Product.countDocuments(filter);
    const items = await Product.find(filter).sort(sort).skip(skip).limit(Number(limit));
    res.json({ total, page: Number(page), items });
  } catch (err) { next(err); }
};
