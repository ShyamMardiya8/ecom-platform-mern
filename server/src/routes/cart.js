const router = require("express").Router();
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const { protect } = require("../middleware/auth");

router.use(protect);
router.get("/", async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id }).populate("items.product");
    res.json(cart || { items: [] });
  } catch (e) { next(e); }
});
router.post("/items", async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body;
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });
    if (product.stockQuantity < quantity) return res.status(400).json({ message: "Not enough stock available" });
    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) cart = new Cart({ user: req.user._id, items: [] });
    const item = cart.items.find(i => i.product.toString() === productId);
    if (item) item.quantity = Math.min(item.quantity + Number(quantity), product.stockQuantity);
    else cart.items.push({ product: productId, quantity: Number(quantity) });
    await cart.save();
    res.json(await cart.populate("items.product"));
  } catch (e) { next(e); }
});
router.delete("/items/:productId", async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.json({ items: [] });
    cart.items = cart.items.filter(i => i.product.toString() !== req.params.productId);
    await cart.save();
    res.json(await cart.populate("items.product"));
  } catch (e) { next(e); }
});
module.exports = router;
