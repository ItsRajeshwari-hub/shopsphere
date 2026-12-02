require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const { Product, Order } = require("./models");


const FREE_SHIP = 999;
const SHIPPING = 49;

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/products", async (req, res) => {
  try {
    const products = await Product.find().sort({ id: 1 }).select("-_id -__v").lean();
    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load products" });
  }
});

app.post("/api/orders", async (req, res) => {
  try {
    const { customer = {}, items } = req.body;
    const c = {};
    for (const k of ["name", "email", "address", "city", "zip"]) {
      c[k] = String(customer[k] || "").trim();
    }
    if (Object.values(c).some(v => !v) || !/^\S+@\S+\.\S+$/.test(c.email)) {
      return res.status(400).json({ error: "Fill in every field with a valid value." });
    }
    if (!Array.isArray(items) || !items.length) {
      return res.status(400).json({ error: "Your cart is empty." });
    }

    const products = await Product.find({ id: { $in: items.map(i => Number(i.id)) } }).lean();
    const lines = [];
    for (const i of items) {
      const p = products.find(p => p.id === Number(i.id));
      const qty = Math.floor(Number(i.qty));
      if (!p || !(qty >= 1 && qty <= 99)) {
        return res.status(400).json({ error: "A product in your cart is no longer available." });
      }
      lines.push({ id: p.id, name: p.name, price: p.price, qty });
    }

    const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
    const shipping = subtotal >= FREE_SHIP ? 0 : SHIPPING;
    const total = Math.round((subtotal + shipping) * 100) / 100;
    const orderNumber = "SS-" + Math.floor(100000 + Math.random() * 900000);

    await Order.create({ orderNumber, customer: c, items: lines, subtotal, shipping, total });
    res.status(201).json({ orderNumber, total });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not place the order. Try again." });
  }
});

const PORT = process.env.PORT || 3000;
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(PORT, () => console.log(`ShopSphere running at http://localhost:${PORT}`));
  })
  .catch(err => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  });