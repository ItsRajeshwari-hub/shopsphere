const mongoose = require("mongoose");

const Product = mongoose.model("Product", new mongoose.Schema({
  id: { type: Number, unique: true },
  name: String,
  cat: String,
  price: Number,
  was: Number,
  rating: Number,
  icon: String,
  color: String,
  img: String
}));

const Order = mongoose.model("Order", new mongoose.Schema({
  orderNumber: String,
  customer: { name: String, email: String, address: String, city: String, zip: String },
  items: [{ id: Number, name: String, price: Number, qty: Number }],
  subtotal: Number,
  shipping: Number,
  total: Number,
  createdAt: { type: Date, default: Date.now }
}));

module.exports = { Product, Order };
