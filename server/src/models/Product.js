const mongoose = require("mongoose");
const productSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  price: { type: Number, required: true, min: 0 },
  category: { type: String, default: "General" },
  stockQuantity: { type: Number, default: 0, min: 0 },
  image: { type: String, default: "" }
}, { timestamps: true });
module.exports = mongoose.model("Product", productSchema);
