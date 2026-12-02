require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { User, Category, Product, Cart, Order, OrderItem } = require("./models");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User, Category, Product, Cart, Order, OrderItem].map(m => m.deleteMany({})));
  await User.create({ name: "Admin", email: "admin@shopsphere.com", role: "admin", password: await bcrypt.hash("Admin@123", 10) });

  const [kitchen, textiles, lighting, decor] = await Category.insertMany([
    { name: "Kitchen", description: "Mugs, jars and serveware" },
    { name: "Textiles", description: "Blankets, cushions and linen" },
    { name: "Lighting", description: "Lamps and lights" },
    { name: "Decor", description: "Vases, mirrors and planters" }
  ]);

  // P(name, price in rupees, stock, category, photo file in server/uploads)
  const P = (name, price, stock, cat, file) =>
    ({ name, price, stock, category: cat._id, description: name, image: "/uploads/" + file });

  await Product.insertMany([
    P("Stoneware Mug", 499, 40, kitchen, "p1.webp"),
    P("Glass Carafe Set", 999, 25, kitchen, "p8.webp"),
    P("Linen Table Runner", 899, 30, textiles, "p2.webp"),
    P("Wool Throw Blanket", 2199, 20, textiles, "p5.webp"),
    P("Cotton Cushion Cover", 599, 50, textiles, "p7.webp"),
    P("Arc Floor Lamp", 3499, 15, lighting, "p3.jpg"),
    P("Ceramic Table Lamp", 1599, 25, lighting, "l1.jpg"),
    P("String Lights", 499, 60, lighting, "p9.avif"),
    P("Ceramic Vase", 1099, 30, decor, "p4.avif"),
    P("Terracotta Planter", 699, 35, decor, "p5.jpg"),
    P("Round Wall Mirror", 2499, 15, decor, "p6.avif")
  ]);

  console.log("Seeded. Admin login: admin@shopsphere.com / Admin@123");
  await mongoose.disconnect();
})();