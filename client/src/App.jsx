import React, { useEffect, useMemo, useState } from "react";

const API = "http://localhost:5000/api";
const money = n => `₹${Number(n || 0).toLocaleString("en-IN")}`;

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("user") || "null"));
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState({ items: [] });
  const [orders, setOrders] = useState([]);
  const [adminOrders, setAdminOrders] = useState([]);
  const [page, setPage] = useState("shop");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [authMode, setAuthMode] = useState("login");

  async function request(path, options = {}) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Something went wrong");
    return data;
  }
  async function loadProducts() {
    try { setProducts(await request(`/products?search=${encodeURIComponent(search)}`)); }
    catch (e) { setMessage(e.message); }
  }
  async function loadCart() {
    if (!token) return setCart({ items: [] });
    try { setCart(await request("/cart")); } catch (e) { setMessage(e.message); }
  }
  async function loadOrders() {
    if (!token) return;
    try {
      setOrders(await request("/orders/my"));
      if (user?.role === "admin") setAdminOrders(await request("/orders"));
    } catch (e) { setMessage(e.message); }
  }
  useEffect(() => { loadProducts(); }, [search]);
  useEffect(() => { loadCart(); loadOrders(); }, [token, user?.role]);

  async function submitAuth(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const body = Object.fromEntries(form.entries());
    try {
      const data = await request(`/auth/${authMode === "login" ? "login" : "register"}`, { method: "POST", body: JSON.stringify(body) });
      localStorage.setItem("token", data.token); localStorage.setItem("user", JSON.stringify(data.user));
      setToken(data.token); setUser(data.user); setMessage(`Welcome, ${data.user.name}!`); setPage("shop");
    } catch (e) { setMessage(e.message); }
  }
  function logout() {
    localStorage.removeItem("token"); localStorage.removeItem("user");
    setToken(""); setUser(null); setCart({ items: [] }); setPage("shop"); setMessage("You have logged out.");
  }
  async function addToCart(productId) {
    if (!token) { setPage("account"); setMessage("Please log in to add items to your cart."); return; }
    try { setCart(await request("/cart/items", { method: "POST", body: JSON.stringify({ productId, quantity: 1 }) })); setMessage("Added to cart."); }
    catch (e) { setMessage(e.message); }
  }
  async function removeFromCart(id) {
    try { setCart(await request(`/cart/items/${id}`, { method: "DELETE" })); }
    catch (e) { setMessage(e.message); }
  }
  const cartTotal = useMemo(() => (cart.items || []).reduce((sum, i) => sum + (i.product?.price || 0) * i.quantity, 0), [cart]);
  async function checkout(e) {
    e.preventDefault();
    try {
      await request("/orders", { method: "POST", body: JSON.stringify({ address: new FormData(e.currentTarget).get("address") }) });
      setMessage("Order placed successfully. Payment is not collected in this demo.");
      await loadCart(); await loadOrders(); await loadProducts(); setPage("orders");
    } catch (e) { setMessage(e.message); }
  }
  async function addProduct(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget).entries());
    body.price = Number(body.price); body.stockQuantity = Number(body.stockQuantity);
    try { await request("/products", { method: "POST", body: JSON.stringify(body) }); e.currentTarget.reset(); await loadProducts(); setMessage("Product added."); }
    catch (e) { setMessage(e.message); }
  }
  async function deleteProduct(id) {
    try { await request(`/products/${id}`, { method: "DELETE" }); await loadProducts(); setMessage("Product deleted."); }
    catch (e) { setMessage(e.message); }
  }
  async function updateStatus(id, status) {
    try { await request(`/orders/${id}/status`, { method: "PUT", body: JSON.stringify({ status }) }); await loadOrders(); setMessage("Order status updated."); }
    catch (e) { setMessage(e.message); }
  }

  return <div className="app">
    <header className="topbar">
      <button className="brand" onClick={() => setPage("shop")}>🛍️ E-com Platform</button>
      <div className="search"><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products..." /></div>
      <nav>
        <button onClick={() => setPage("shop")}>Shop</button>
        <button onClick={() => setPage("cart")}>Cart ({(cart.items || []).reduce((s,i)=>s+i.quantity,0)})</button>
        {token && <button onClick={() => setPage("orders")}>My Orders</button>}
        {user?.role === "admin" && <button onClick={() => setPage("admin")}>Admin</button>}
        {token ? <button className="outline" onClick={logout}>Logout</button> : <button className="outline" onClick={() => setPage("account")}>Login</button>}
      </nav>
    </header>
    <main>
      {message && <div className="notice"><span>{message}</span><button onClick={() => setMessage("")}>×</button></div>}
      {page === "shop" && <>
        <section className="hero"><div><p className="eyebrow">SIMPLE • SMART • ONLINE</p><h1>Find something<br/>you’ll love.</h1><p>Browse products, add them to your cart and place your order.</p><button onClick={() => document.getElementById("catalog")?.scrollIntoView({behavior:"smooth"})}>Explore products</button></div><div className="hero-art">🛒<span>✨</span></div></section>
        <section id="catalog"><div className="section-head"><div><p className="eyebrow">OUR COLLECTION</p><h2>Featured products</h2></div><span>{products.length} products</span></div>
          {products.length ? <div className="products">{products.map(p => <article className="product" key={p._id}>
            <div className="product-image">{p.image ? <img src={p.image} alt={p.title} onError={e=>e.currentTarget.style.display="none"}/> : <span>📦</span>}</div>
            <p className="category">{p.category || "General"}</p><h3>{p.title}</h3><p className="desc">{p.description}</p>
            <div className="product-bottom"><strong>{money(p.price)}</strong><button disabled={p.stockQuantity < 1} onClick={() => addToCart(p._id)}>{p.stockQuantity < 1 ? "Out of stock" : "Add to cart"}</button></div>
            <small>{p.stockQuantity} in stock</small>
            {user?.role === "admin" && <button className="delete" onClick={() => deleteProduct(p._id)}>Delete product</button>}
          </article>)}</div> : <div className="empty">No products yet. Admin can add products from the Admin page.</div>}
        </section>
      </>}
      {page === "account" && <section className="auth-card"><p className="eyebrow">YOUR ACCOUNT</p><h2>{authMode === "login" ? "Welcome back" : "Create account"}</h2><form onSubmit={submitAuth}>
        {authMode === "register" && <label>Your name<input name="name" required placeholder="Full name"/></label>}
        <label>Email<input name="email" type="email" required placeholder="you@example.com"/></label>
        <label>Password<input name="password" type="password" minLength="6" required placeholder="At least 6 characters"/></label>
        <button className="wide">{authMode === "login" ? "Login" : "Register"}</button>
      </form><p className="switch">{authMode === "login" ? "New here?" : "Already have an account?"} <button onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}>{authMode === "login" ? "Create account" : "Login"}</button></p></section>}
      {page === "cart" && <section><div className="section-head"><div><p className="eyebrow">YOUR BAG</p><h2>Shopping cart</h2></div></div>
        {!token ? <div className="empty">Please log in to see your cart.</div> : !(cart.items || []).length ? <div className="empty">Your cart is empty. Go shopping!</div> :
        <div className="cart-layout"><div className="cart-list">{cart.items.map(i=><div className="cart-row" key={i.product._id}><div className="mini-image">📦</div><div className="cart-info"><b>{i.product.title}</b><span>{money(i.product.price)} × {i.quantity}</span></div><strong>{money(i.product.price*i.quantity)}</strong><button className="remove" onClick={()=>removeFromCart(i.product._id)}>Remove</button></div>)}</div>
        <aside className="summary"><h3>Order summary</h3><p>Subtotal <b>{money(cartTotal)}</b></p><p>Shipping <b>Free</b></p><hr/><h2>{money(cartTotal)}</h2><form onSubmit={checkout}><label>Delivery address<textarea name="address" required placeholder="House number, street, city, PIN code"/></label><button className="wide">Place order</button></form><small>Demo checkout only — no online payment is collected.</small></aside></div>}
      </section>}
      {page === "orders" && <section><p className="eyebrow">ORDER HISTORY</p><h2>My orders</h2>{!orders.length ? <div className="empty">You have not placed any orders yet.</div> : <div className="orders">{orders.map(o=><article className="order-card" key={o._id}><div className="order-head"><b>Order #{o._id.slice(-7).toUpperCase()}</b><span className="status">{o.status}</span></div><p>{new Date(o.createdAt).toLocaleString()}</p>{o.items.map((i,n)=><p key={n}>{i.title} × {i.quantity} — {money(i.price*i.quantity)}</p>)}<hr/><b>Total: {money(o.total)}</b><p className="muted">Delivery: {o.address}</p></article>)}</div>}</section>}
      {page === "admin" && user?.role === "admin" && <section><p className="eyebrow">STORE MANAGEMENT</p><h2>Admin dashboard</h2><div className="admin-grid"><form className="summary" onSubmit={addProduct}><h3>Add a product</h3><label>Product name<input name="title" required/></label><label>Description<textarea name="description"/></label><label>Price (₹)<input name="price" type="number" min="0" step="0.01" required/></label><label>Category<input name="category" placeholder="General"/></label><label>Stock quantity<input name="stockQuantity" type="number" min="0" defaultValue="10"/></label><label>Image URL (optional)<input name="image" type="url" placeholder="https://..."/></label><button className="wide">Add product</button></form>
        <div><h3>Products ({products.length})</h3><div className="admin-list">{products.map(p=><div key={p._id}><span>{p.title}<small>{money(p.price)} · stock {p.stockQuantity}</small></span><button className="remove" onClick={()=>deleteProduct(p._id)}>Delete</button></div>)}</div></div></div>
        <h3 className="subhead">Manage orders</h3>{!adminOrders.length ? <div className="empty">No orders yet.</div> : <div className="orders">{adminOrders.map(o=><article className="order-card" key={o._id}><div className="order-head"><b>{o.user?.name || "Customer"} — {money(o.total)}</b><select value={o.status} onChange={e=>updateStatus(o._id,e.target.value)}>{["Placed","Processing","Shipped","Out for Delivery","Delivered","Cancelled"].map(s=><option key={s}>{s}</option>)}</select></div><p>{o.user?.email} · {o.address}</p>{o.items.map((i,n)=><p key={n}>{i.title} × {i.quantity}</p>)}</article>)}</div>}
      </section>}
      {page === "admin" && user?.role !== "admin" && <div className="empty">Admin access only. Log in with an admin account.</div>}
    </main>
    <footer>© 2026 E-com Platform · Built with the MERN stack</footer>
  </div>;
}
