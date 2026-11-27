const mongoose = require("mongoose");
const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    title: String, price: Number, quantity: Number
  }],
  total: { type: Number, required: true },
  address: { type: String, required: true },
  status: { type: String, enum: ["Placed", "Processing", "Shipped", "Out for Delivery", "Delivered", "Cancelled"], default: "Placed" }
}, { timestamps: true });
module.exports = mongoose.model("Order", orderSchema);
