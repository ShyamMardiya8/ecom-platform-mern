const router = require("express").Router();
const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Order = require("../models/Order");
const { protect, adminOnly } = require("../middleware/auth");

router.post("/", protect, async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    let created;
    await session.withTransaction(async () => {
      const cart = await Cart.findOne({ user: req.user._id }).populate("items.product").session(session);
      if (!cart || !cart.items.length) throw Object.assign(new Error("Your cart is empty"), { status: 400 });
      if (!req.body.address?.trim()) throw Object.assign(new Error("Delivery address is required"), { status: 400 });
      let total = 0;
      const items = [];
      for (const item of cart.items) {
        const product = await Product.findOneAndUpdate(
          { _id: item.product._id, stockQuantity: { $gte: item.quantity } },
          { $inc: { stockQuantity: -item.quantity } }, { new: true, session }
        );
        if (!product) throw Object.assign(new Error(`Not enough stock for ${item.product.title}`), { status: 400 });
        total += item.product.price * item.quantity;
        items.push({ product: item.product._id, title: item.product.title, price: item.product.price, quantity: item.quantity });
      }
      [created] = await Order.create([{ user: req.user._id, items, total, address: req.body.address.trim() }], { session });
      cart.items = [];
      await cart.save({ session });
    });
    res.status(201).json(created);
  } catch (e) { next(e); }
  finally { await session.endSession(); }
});
router.get("/my", protect, async (req, res, next) => {
  try { res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 })); }
  catch (e) { next(e); }
});
router.get("/", protect, adminOnly, async (_req, res, next) => {
  try { res.json(await Order.find().populate("user", "name email").sort({ createdAt: -1 })); }
  catch (e) { next(e); }
});
router.put("/:id/status", protect, adminOnly, async (req, res, next) => {
  try {
    const allowed = ["Processing", "Shipped", "Out for Delivery", "Delivered", "Cancelled"];
    if (!allowed.includes(req.body.status)) return res.status(400).json({ message: "Invalid order status" });
    const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(order);
  } catch (e) { next(e); }
});
module.exports = router;
