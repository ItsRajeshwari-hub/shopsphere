// ---- Edit this list to change your catalogue ----
let PRODUCTS = [];
const FREE_SHIP = 999;
const SHIPPING = 49;
const KEY = "hh_cart_v1";

const $ = s => document.querySelector(s);
const money = n => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const state = { cat: "All", q: "", sort: "featured", cart: load() };

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state.cart)); } catch {}
}
const byId = id => PRODUCTS.find(p => p.id === id);

// ---- Product grid ----
function renderChips() {
  const cats = ["All", ...new Set(PRODUCTS.map(p => p.cat))];
  $("#chips").innerHTML = cats.map(c =>
    `<button class="chip" data-cat="${c}" aria-pressed="${c === state.cat}">${c}</button>`).join("");
}

function renderGrid() {
  let list = PRODUCTS.filter(p =>
    (state.cat === "All" || p.cat === state.cat) &&
    p.name.toLowerCase().includes(state.q.toLowerCase()));
  if (state.sort === "low") list.sort((a, b) => a.price - b.price);
  if (state.sort === "high") list.sort((a, b) => b.price - a.price);
  if (state.sort === "rating") list.sort((a, b) => b.rating - a.rating);

  $("#resultInfo").textContent = `${list.length} product${list.length === 1 ? "" : "s"}`;
  $("#grid").innerHTML = list.length ? list.map(p => `
    <article class="card">
      <div class="thumb" style="background:${p.color}">${p.was ? '<span class="badge">Sale</span>' : ""}${p.img ? `<img src="${p.img}" alt="${p.name}" loading="lazy">` : `<span aria-hidden="true">${p.icon}</span>`}</div>
      <div class="body">
        <h3>${p.name}</h3>
        <div class="meta">${p.cat}${p.rating != null ? ` · ★ ${p.rating}` : ""}</div>
        <div class="price"><strong>${money(p.price)}</strong>${p.was ? `<s>${money(p.was)}</s>` : ""}</div>
        <button class="add" data-add="${p.id}">Add to cart</button>
      </div>
    </article>`).join("")
    : `<p class="empty">No products match “${state.q}”. Try a different search or category.</p>`;
}

// ---- Cart ----
const total = () => state.cart.reduce((s, i) => s + byId(i.id).price * i.qty, 0);
const count = () => state.cart.reduce((s, i) => s + i.qty, 0);

function renderCart() {
  $("#cartCount").textContent = count();
  const sub = total();
  $("#subtotal").textContent = money(sub);
  $("#checkoutBtn").disabled = !state.cart.length;
  $("#clearBtn").hidden = !state.cart.length;

  const left = FREE_SHIP - sub;
  $("#shipText").textContent = left > 0 ? `Add ${money(left)} more for free shipping` : "You've unlocked free shipping";
  $("#shipBar").style.width = Math.min(100, (sub / FREE_SHIP) * 100) + "%";

  $("#cartItems").innerHTML = state.cart.length ? state.cart.map(i => {
    const p = byId(i.id);
    return `<div class="item">
      <div class="mini" style="background:${p.color || '#F2F4F7'}">${p.img ? `<img src="${p.img}" alt="${p.name}">` : (p.icon || "")}</div>
      <div><h4>${p.name}</h4>
        <div class="qty"><button data-dec="${p.id}" aria-label="Decrease quantity">−</button><span>${i.qty}</span><button data-inc="${p.id}" aria-label="Increase quantity">+</button></div>
        <button class="rm" data-rm="${p.id}">Remove</button></div>
      <strong>${money(p.price * i.qty)}</strong></div>`;
  }).join("") : `<p class="empty">Your cart is empty. Add something you like.</p>`;
  save();
}

function addToCart(id) {
  const row = state.cart.find(i => i.id === id);
  row ? row.qty++ : state.cart.push({ id, qty: 1 });
  renderCart();
  toast(`${byId(id).name} added to cart`);
}
function changeQty(id, d) {
  const row = state.cart.find(i => i.id === id);
  if (!row) return;
  row.qty += d;
  if (row.qty <= 0) state.cart = state.cart.filter(i => i.id !== id);
  renderCart();
}

// ---- Drawer / modal ----
let lastFocus;
function openDrawer() {
  lastFocus = document.activeElement;
  $("#drawer").classList.add("open");
  $("#drawer").setAttribute("aria-hidden", "false");
  $("#overlay").hidden = false;
  $("#closeCart").focus();
}
function closeDrawer() {
  $("#drawer").classList.remove("open");
  $("#drawer").setAttribute("aria-hidden", "true");
  $("#overlay").hidden = true;
  lastFocus && lastFocus.focus();
}
function openModal() {
  $("#modalTotal").textContent = money(total() + (total() >= FREE_SHIP ? 0 : SHIPPING));
  $("#formError").textContent = "";
  $("#checkoutForm").hidden = false;
  $("#success").hidden = true;
  $("#modal").hidden = false;
  $("#checkoutForm").elements.name.focus();
}
function closeModal() { $("#modal").hidden = true; }

let t;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(t);
  t = setTimeout(() => el.classList.remove("show"), 1800);
}

// ---- Events ----
$("#chips").addEventListener("click", e => {
  const b = e.target.closest("[data-cat]");
  if (!b) return;
  state.cat = b.dataset.cat; renderChips(); renderGrid();
});
$("#search").addEventListener("input", e => { state.q = e.target.value.trim(); renderGrid(); });
$("#sort").addEventListener("change", e => { state.sort = e.target.value; renderGrid(); });
$("#grid").addEventListener("click", e => {
  const b = e.target.closest("[data-add]");
  if (b) addToCart(+b.dataset.add);
});
$("#cartItems").addEventListener("click", e => {
  const t = e.target;
  if (t.dataset.inc) changeQty(+t.dataset.inc, 1);
  if (t.dataset.dec) changeQty(+t.dataset.dec, -1);
  if (t.dataset.rm) changeQty(+t.dataset.rm, -999);
});
$("#openCart").addEventListener("click", openDrawer);
$("#closeCart").addEventListener("click", closeDrawer);
$("#overlay").addEventListener("click", closeDrawer);
$("#clearBtn").addEventListener("click", () => { state.cart = []; renderCart(); });
$("#checkoutBtn").addEventListener("click", () => { closeDrawer(); openModal(); });
$("#cancelModal").addEventListener("click", () => { closeModal(); openDrawer(); });
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (!$("#modal").hidden) closeModal(); else closeDrawer();
});

$("#checkoutForm").addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target;
  let ok = true;
  [...f.elements].forEach(el => {
    if (el.tagName !== "INPUT") return;
    const bad = !el.value.trim() || (el.type === "email" && !/^\S+@\S+\.\S+$/.test(el.value));
    el.classList.toggle("bad", bad);
    if (bad) ok = false;
  });
  if (!ok) { $("#formError").textContent = "Fill in every field with a valid value to continue."; return; }

  const btn = f.querySelector("button[type=submit]");
  btn.disabled = true;
  btn.textContent = "Placing order…";
  try {
    const first = f.elements.name.value.trim().split(" ")[0];
    const email = f.elements.email.value.trim();
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer: {
          name: f.elements.name.value,
          email: f.elements.email.value,
          address: f.elements.address.value,
          city: f.elements.city.value,
          zip: f.elements.zip.value
        },
        items: state.cart
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Order failed");

    $("#successMsg").textContent = `Thanks, ${first}. Order ${data.orderNumber} is confirmed. A receipt is on its way to ${email}.`;
    state.cart = []; renderCart(); f.reset();
    f.hidden = true; $("#success").hidden = false;
  } catch (err) {
    $("#formError").textContent = err.message || "Could not place the order. Try again.";
  } finally {
    btn.disabled = false;
    btn.textContent = "Place order";
  }
});
  

$("#doneBtn").addEventListener("click", closeModal);

// ---- Init ----
  async function init() {
    try {
      const res = await fetch("/api/products");
      if (!res.ok) throw new Error("Bad response");
      PRODUCTS = await res.json();
    } catch {
      $("#grid").innerHTML = `<p class="empty">Products could not be loaded. Check that the server is running.</p>`;
      return;
    }
    state.cart = state.cart.filter(i => byId(i.id));
    renderChips(); renderGrid(); renderCart();
  }
  init();
