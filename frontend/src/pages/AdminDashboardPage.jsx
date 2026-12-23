import { useMemo, useState } from "react";
import { formatPrice, imageUrl } from "../data/products";
import { Icon } from "../components/Storefront";

const sections = ["Overview", "Products", "Orders", "Customers", "Inventory", "Analytics", "Settings"];
const orderStatuses = ["Processing", "Shipped", "Delivered", "Cancelled"];
const colorOptions = ["sand", "peach", "lilac", "mint", "yellow", "blue"];
const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;
const DASHBOARD_TODAY = Math.floor(Date.now() / DAY_MILLISECONDS);
const WEEKDAY_FORMATTER = new Intl.DateTimeFormat(undefined, { weekday: "short" });

function emptyProduct() {
  return {
    name: "",
    category: "Electronics",
    price: "",
    oldPrice: "",
    rating: "4.5",
    reviews: "0",
    badge: "New arrival",
    image: "",
    imageAlt: "",
    color: "sand",
    stock: "0",
    description: "",
  };
}

function readAdminProfile(user) {
  try {
    return JSON.parse(localStorage.getItem("shopsphere-admin-profile")) || {
      name: user?.name || "ShopSphere Admin",
      email: user?.email || "admin@shopsphere.demo",
      lowStockThreshold: 5,
    };
  } catch {
    return {
      name: user?.name || "ShopSphere Admin",
      email: user?.email || "admin@shopsphere.demo",
      lowStockThreshold: 5,
    };
  }
}

function MetricCard({ label, value, note, tone = "olive" }) {
  return (
    <article className={`admin-metric metric-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

function EmptyTable({ children }) {
  return <div className="admin-empty-state">{children}</div>;
}

function AdminProductForm({ initialProduct, categories, onClose, onSave }) {
  const [form, setForm] = useState(initialProduct || emptyProduct());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function update(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    const price = Number(form.price);
    const stock = Number(form.stock);
    const rating = Number(form.rating);
    const reviews = Number(form.reviews);
    const oldPrice = form.oldPrice === "" || form.oldPrice == null ? null : Number(form.oldPrice);
    if (!form.name.trim() || !form.description.trim() || !form.image.trim()) {
      setError("Name, image ID, and description are required.");
      return;
    }
    if (!Number.isFinite(price) || price <= 0 || !Number.isInteger(stock) || stock < 0) {
      setError("Enter a positive price and a non-negative whole stock quantity.");
      return;
    }
    if (!Number.isFinite(rating) || rating < 0 || rating > 5 || !Number.isInteger(reviews) || reviews < 0) {
      setError("Rating must be between 0 and 5, and reviews must be a whole number.");
      return;
    }
    if (oldPrice !== null && (!Number.isFinite(oldPrice) || oldPrice <= price)) {
      setError("Original price must be greater than the current price.");
      return;
    }
    setSaving(true);
    setError("");
    const discount =
      oldPrice !== null && oldPrice > price
        ? Number((((oldPrice - price) / oldPrice) * 100).toFixed(2))
        : 0;
    try {
      await onSave({
        ...form,
        name: form.name.trim(),
        category: form.category.trim(),
        price,
        oldPrice,
        discount,
        rating,
        reviews,
        stock,
        image: form.image.trim().replace(/^https:\/\/images\.unsplash\.com\//, "").split("?")[0],
        imageAlt: form.imageAlt.trim() || form.name.trim(),
        description: form.description.trim(),
      });
    } catch (saveError) {
      setError(saveError.message || "Could not save this product to the API.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="product-form-title">
        <div className="admin-modal-heading">
          <div><span className="admin-eyebrow">CATALOG MANAGEMENT</span><h2 id="product-form-title">{initialProduct ? "Edit product" : "Add a product"}</h2></div>
          <button type="button" className="admin-icon-button" onClick={onClose} aria-label="Close product form"><Icon name="close" /></button>
        </div>
        <form className="admin-form-grid" onSubmit={submit}>
          <label className="admin-field admin-field-wide"><span>Product name</span><input name="name" value={form.name} onChange={update} required /></label>
          <label className="admin-field"><span>Category</span><select name="category" value={form.category} onChange={update}>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
          <label className="admin-field"><span>Badge</span><input name="badge" value={form.badge} onChange={update} /></label>
          <label className="admin-field"><span>Price</span><input name="price" type="number" min="0.01" step="0.01" value={form.price} onChange={update} required /></label>
          <label className="admin-field"><span>Original price (optional)</span><input name="oldPrice" type="number" min="0" step="0.01" value={form.oldPrice ?? ""} onChange={update} /></label>
          <label className="admin-field"><span>Rating (0–5)</span><input name="rating" type="number" min="0" max="5" step="0.1" value={form.rating} onChange={update} required /></label>
          <label className="admin-field"><span>Review count</span><input name="reviews" type="number" min="0" step="1" value={form.reviews} onChange={update} required /></label>
          <label className="admin-field"><span>Stock quantity</span><input name="stock" type="number" min="0" step="1" value={form.stock} onChange={update} required /></label>
          <label className="admin-field"><span>Image tone</span><select name="color" value={form.color} onChange={update}>{colorOptions.map((color) => <option key={color} value={color}>{color}</option>)}</select></label>
          <label className="admin-field admin-field-wide"><span>Unsplash photo ID or Unsplash image URL</span><input name="image" value={form.image} onChange={update} placeholder="photo-1505740420928-5e560c06d30e" required /></label>
          <label className="admin-field admin-field-wide"><span>Image description</span><input name="imageAlt" value={form.imageAlt} onChange={update} /></label>
          <label className="admin-field admin-field-wide"><span>Description</span><textarea name="description" rows="3" value={form.description} onChange={update} required /></label>
          {error && <p className="admin-form-error admin-field-wide" role="alert">{error}</p>}
          <div className="admin-form-actions admin-field-wide"><button type="button" className="admin-secondary-button" onClick={onClose} disabled={saving}>Cancel</button><button type="submit" className="admin-primary-button" disabled={saving}>{saving ? "Saving…" : initialProduct ? "Save changes" : "Add product"}</button></div>
        </form>
      </section>
    </div>
  );
}

function ProductPreview({ product, onClose }) {
  return (
    <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="admin-preview-modal" role="dialog" aria-modal="true" aria-labelledby="product-preview-title">
        <button type="button" className="admin-icon-button admin-preview-close" onClick={onClose} aria-label="Close product preview"><Icon name="close" /></button>
        <img src={imageUrl(product.image, 700, 650)} alt={product.imageAlt} />
        <div className="admin-preview-copy"><span className="admin-eyebrow">{product.category} · {product.badge}</span><h2 id="product-preview-title">{product.name}</h2><div className="admin-preview-price">{formatPrice(product.price)} {product.oldPrice && <del>{formatPrice(product.oldPrice)}</del>}</div><p>{product.description}</p><span className="admin-stock-pill">{product.stock} in stock</span></div>
      </section>
    </div>
  );
}

function MiniChart({ title, points, valueKey, formatValue, color = "olive" }) {
  const max = Math.max(1, ...points.map((point) => point[valueKey]));
  return (
    <section className="admin-panel admin-chart-panel">
      <div className="admin-panel-heading"><div><span className="admin-eyebrow">LAST 7 DAYS</span><h2>{title}</h2></div><span className="admin-chart-total">{formatValue(points.reduce((sum, point) => sum + point[valueKey], 0))}</span></div>
      <div className={`admin-chart-bars chart-${color}`} role="img" aria-label={`${title} over the last seven days`}>
        {points.map((point) => <div className="admin-chart-column" key={`${title}-${point.key}`}><span className="admin-chart-tooltip">{formatValue(point[valueKey])}</span><div className="admin-chart-track"><span style={{ height: `${Math.max(point[valueKey] ? 8 : 2, (point[valueKey] / max) * 100)}%` }} /></div><small>{point.label}</small></div>)}
      </div>
    </section>
  );
}

export default function AdminDashboardPage({
  products,
  orders,
  ordersLoading = false,
  ordersError = "",
  onRetryOrders,
  onUpdateOrderStatus,
  customers,
  customersLoading = false,
  customersError = "",
  onRetryCustomers,
  productsLoading,
  productsError,
  onRetryProducts,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
  user,
}) {
  const [section, setSection] = useState("Overview");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [productModal, setProductModal] = useState(null);
  const [viewProduct, setViewProduct] = useState(null);
  const [notice, setNotice] = useState("");
  const [orderActionError, setOrderActionError] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState("");
  const [profile, setProfile] = useState(() => readAdminProfile(user));
  const [settingsSaved, setSettingsSaved] = useState(false);

  const revenue = orders.filter((order) => order.status !== "Cancelled").reduce((sum, order) => sum + Number(order.total || 0), 0);
  const lowStock = products.filter((product) => product.stock <= Number(profile.lowStockThreshold ?? 5));
  const filteredProducts = products.filter((product) => `${product.name} ${product.category}`.toLowerCase().includes(search.toLowerCase()));
  const filteredOrders = orders.filter((order) => {
    const matchesSearch = `${order.id} ${order.customer?.fullName || ""} ${order.customer?.email || ""} ${order.paymentMethod || ""}`.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "All statuses" || (order.status || "Processing") === statusFilter;
    return matchesSearch && matchesStatus;
  });
  const filteredCustomers = customers.filter((customer) => `${customer.name} ${customer.email} ${customer.phone}`.toLowerCase().includes(search.toLowerCase()));
  const chartPoints = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) => {
      const day = DASHBOARD_TODAY - (6 - index);
      const dayOrders = orders.filter((order) => {
        const createdDay = Math.floor(Date.parse(order.createdAt || "") / DAY_MILLISECONDS);
        return createdDay === day;
      });
      const activeOrders = dayOrders.filter((order) => order.status !== "Cancelled");
      return {
        key: String(day),
        label: WEEKDAY_FORMATTER.format(day * DAY_MILLISECONDS),
        orders: dayOrders.length,
        sales: activeOrders.reduce((sum, order) => sum + Number(order.total || 0), 0),
      };
    });
  }, [orders]);

  function filteredTitle() {
    return section === "Products" ? "Product catalog" : section === "Orders" ? "Orders" : section === "Customers" ? "Customers" : "Inventory";
  }

  async function saveProduct(product) {
    const isEditing = Boolean(productModal?.product);
    if (productModal?.product) {
      await onUpdateProduct({ ...productModal.product, ...product });
    } else {
      await onCreateProduct(product);
    }
    setProductModal(null);
    setNotice(isEditing ? "Product changes saved." : "Product added to the catalog.");
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Delete “${product.name}” from the catalog? This cannot be undone.`)) return;
    try {
      await onDeleteProduct(product);
      setNotice(`${product.name} was deleted.`);
    } catch (error) {
      setNotice(error.message || "Could not delete the product from the API.");
    }
  }

  async function updateStatus(orderId, status) {
    setUpdatingOrderId(orderId);
    setOrderActionError("");
    setNotice("");
    try {
      const updated = await onUpdateOrderStatus(orderId, status);
      const statusLabel = updated?.status || status;
      setNotice(
        updated?.status === "Cancelled"
          ? `Order ${orderId} marked cancelled and stock restored.`
          : `Order ${orderId} marked ${statusLabel.toLowerCase()}.`,
      );
    } catch (error) {
      setOrderActionError(
        error.message || `Could not update status for order ${orderId}.`,
      );
    } finally {
      setUpdatingOrderId("");
    }
  }

  function saveProfile(event) {
    event.preventDefault();
    try {
      localStorage.setItem("shopsphere-admin-profile", JSON.stringify(profile));
      setSettingsSaved(true);
      setNotice("Admin profile and settings saved on this device.");
    } catch {
      setSettingsSaved(false);
      setNotice("Could not save these settings in localStorage.");
    }
  }

  const metrics = [
    { label: "Products", value: products.length, note: `${lowStock.length} at or below low-stock threshold`, tone: "olive" },
    { label: "Orders", value: ordersLoading && !orders.length ? "…" : orders.length, note: `${orders.filter((order) => (order.status || "Processing") === "Processing").length} processing`, tone: "clay" },
    { label: "Customers", value: customersLoading && !customers.length ? "…" : customers.length, note: "Registered customer accounts", tone: "sage" },
    { label: "Revenue", value: ordersLoading && !orders.length ? "…" : formatPrice(revenue), note: "Excludes cancelled orders", tone: "gold" },
  ];

  return (
    <div className="admin-app">
      <aside className="admin-sidebar">
        <a className="admin-brand" href="/" aria-label="ShopSphere home"><span className="brand-mark">S<span>.</span></span><span>ShopSphere<small>STUDIO ADMIN</small></span></a>
        <span className="admin-sidebar-label">WORKSPACE</span>
        <nav className="admin-nav" aria-label="Admin sections">
          {sections.map((item, index) => <button type="button" key={item} className={section === item ? "active" : ""} onClick={() => { setSection(item); setSearch(""); setNotice(""); setOrderActionError(""); }}><span className="admin-nav-number">0{index + 1}</span>{item}{item === "Orders" && <span className="admin-nav-count">{orders.length}</span>}</button>)}
        </nav>
        <div className="admin-sidebar-bottom"><span className="admin-status-dot" /> LIVE SPRING BOOT API · ORDERS &amp; CATALOG</div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div><span className="admin-eyebrow">SHOPSPHERE / ADMIN</span><h1>{section === "Overview" ? "Good morning, " : ""}<em>{section === "Overview" ? (user?.name?.split(" ")[0] || "Admin") : section}</em></h1></div>
          <div className="admin-topbar-user"><span className="admin-avatar">{(user?.name || profile.name || "A").slice(0, 1).toUpperCase()}</span><span><strong>{user?.name || profile.name}</strong><small>{user?.role === "ADMIN" ? "Administrator" : "Demo administrator"}</small></span></div>
        </header>

        {notice && <div className="admin-notice" role="status"><Icon name="check" size={16} />{notice}<button type="button" onClick={() => setNotice("")} aria-label="Dismiss notice"><Icon name="close" size={14} /></button></div>}
        <div className="admin-demo-note"><Icon name="shield" size={15} /> Auth, products, orders, and customers use the Spring Boot API. Workspace preferences are stored locally in this browser.</div>
        {productsError && <div className="admin-api-error" role="alert"><span>{productsError}</span><button type="button" className="admin-secondary-button" onClick={onRetryProducts}>Retry product API</button></div>}
        {ordersError && <div className="admin-api-error" role="alert"><span>{ordersError}</span><button type="button" className="admin-secondary-button" onClick={onRetryOrders}>Retry orders API</button></div>}
        {orderActionError && <div className="admin-api-error" role="alert"><span>{orderActionError}</span><button type="button" className="admin-secondary-button" onClick={() => setOrderActionError("")}>Dismiss</button></div>}
        {customersError && section === "Customers" && <div className="admin-api-error" role="alert"><span>{customersError}</span><button type="button" className="admin-secondary-button" onClick={onRetryCustomers}>Retry customers API</button></div>}

        {section === "Overview" && (
          <>
            <div className="admin-metrics-grid">{metrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}</div>
            <div className="admin-overview-grid">
              <MiniChart title="Sales" points={chartPoints} valueKey="sales" formatValue={formatPrice} />
              <MiniChart title="Orders placed" points={chartPoints} valueKey="orders" formatValue={(value) => String(value)} color="clay" />
              <section className="admin-panel admin-recent-panel"><div className="admin-panel-heading"><div><span className="admin-eyebrow">LATEST ACTIVITY</span><h2>Recent orders</h2></div><button type="button" className="admin-text-button" onClick={() => setSection("Orders")}>View all →</button></div>{ordersLoading && !orders.length ? <EmptyTable>Loading recent orders…</EmptyTable> : ordersError && !orders.length ? <EmptyTable>Orders are unavailable until the API responds.</EmptyTable> : orders.length ? <div className="admin-recent-orders">{orders.slice(0, 5).map((order) => <div key={order.id}><span className="admin-order-id">{order.id}</span><span>{order.customer?.fullName || "Customer"}</span><strong>{formatPrice(Number(order.total || 0))}</strong><StatusBadge status={order.status || "Processing"} /></div>)}</div> : <EmptyTable>No orders yet.</EmptyTable>}</section>
              <section className="admin-panel admin-low-stock-panel"><div className="admin-panel-heading"><div><span className="admin-eyebrow">INVENTORY WATCH</span><h2>Needs attention</h2></div><button type="button" className="admin-text-button" onClick={() => setSection("Inventory")}>Inventory →</button></div>{lowStock.length ? lowStock.slice(0, 5).map((product) => <div className="admin-low-stock-row" key={product.id}><span>{product.name}</span><strong>{product.stock} left</strong></div>) : <EmptyTable>All products are above the low-stock threshold.</EmptyTable>}</section>
            </div>
          </>
        )}

        {["Products", "Orders", "Customers", "Inventory"].includes(section) && (
          <section className="admin-panel admin-table-panel">
            <div className="admin-panel-heading admin-table-heading"><div><span className="admin-eyebrow">CATALOG / OPERATIONS</span><h2>{filteredTitle()}</h2></div><div className="admin-table-tools"><label className="admin-search"><Icon name="search" size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${section.toLowerCase()}…`} aria-label={`Search ${section.toLowerCase()}`} /></label>{section === "Products" && <button type="button" className="admin-primary-button" onClick={() => setProductModal({ product: null })}><Icon name="plus" size={16} /> Add product</button>}{section === "Orders" && <select className="admin-filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter orders by status"><option>All statuses</option>{orderStatuses.map((status) => <option key={status}>{status}</option>)}</select>}</div></div>
            <div className="admin-table-wrap">
              {section === "Products" && (productsLoading ? <EmptyTable>Loading products from Spring Boot…</EmptyTable> : productsError && !products.length ? <EmptyTable>Products are unavailable until the API responds.</EmptyTable> : <ProductsTable products={filteredProducts} onView={setViewProduct} onEdit={(product) => setProductModal({ product })} onDelete={deleteProduct} />)}
              {section === "Inventory" && (productsLoading ? <EmptyTable>Loading inventory from Spring Boot…</EmptyTable> : productsError && !products.length ? <EmptyTable>Inventory is unavailable until the API responds.</EmptyTable> : <InventoryTable products={filteredProducts} threshold={Number(profile.lowStockThreshold ?? 5)} />)}
              {section === "Orders" && (ordersLoading ? <EmptyTable>Loading orders from Spring Boot…</EmptyTable> : ordersError && !orders.length ? <EmptyTable>Orders are unavailable until the API responds.</EmptyTable> : <OrdersTable orders={filteredOrders} updatingOrderId={updatingOrderId} onStatusChange={updateStatus} />)}
              {section === "Customers" && (customersLoading ? <EmptyTable>Loading customers from Spring Boot…</EmptyTable> : customersError && !customers.length ? <EmptyTable>Customers are unavailable until the API responds.</EmptyTable> : <CustomersTable customers={filteredCustomers} orders={orders} ordersUnavailable={Boolean((ordersLoading || ordersError) && !orders.length)} />)}
            </div>
          </section>
        )}

        {section === "Analytics" && <div className="admin-analytics-grid"><MiniChart title="Sales" points={chartPoints} valueKey="sales" formatValue={formatPrice} /><MiniChart title="Orders placed" points={chartPoints} valueKey="orders" formatValue={(value) => String(value)} color="clay" /><section className="admin-panel admin-analytics-summary"><span className="admin-eyebrow">LIFETIME PERFORMANCE</span><h2>{ordersLoading && !orders.length ? "…" : formatPrice(revenue)}</h2><p>Revenue from orders that have not been cancelled.</p><div><span>Total orders</span><strong>{ordersLoading && !orders.length ? "…" : orders.length}</strong></div><div><span>Average order value</span><strong>{ordersLoading && !orders.length ? "…" : orders.length ? formatPrice(revenue / Math.max(1, orders.filter((order) => order.status !== "Cancelled").length)) : formatPrice(0)}</strong></div></section></div>}

        {section === "Settings" && <section className="admin-panel admin-settings-panel"><div className="admin-panel-heading"><div><span className="admin-eyebrow">WORKSPACE PREFERENCES</span><h2>Admin profile & settings</h2></div></div><form className="admin-settings-form" onSubmit={saveProfile}><label className="admin-field"><span>Display name</span><input value={profile.name || ""} onChange={(event) => { setSettingsSaved(false); setProfile((current) => ({ ...current, name: event.target.value })); }} required /></label><label className="admin-field"><span>Email address</span><input type="email" value={profile.email || ""} onChange={(event) => { setSettingsSaved(false); setProfile((current) => ({ ...current, email: event.target.value })); }} required /></label><label className="admin-field"><span>Low-stock alert threshold</span><input type="number" min="0" step="1" value={profile.lowStockThreshold ?? 5} onChange={(event) => { setSettingsSaved(false); setProfile((current) => ({ ...current, lowStockThreshold: Number(event.target.value) })); }} required /></label><label className="admin-settings-check"><input type="checkbox" checked={profile.orderAlerts !== false} onChange={(event) => { setSettingsSaved(false); setProfile((current) => ({ ...current, orderAlerts: event.target.checked })); }} /><span>Show order activity in dashboard overview</span></label><p className="admin-setting-disclaimer">Settings are saved in this browser only; they do not control a secured admin account.</p><button type="submit" className="admin-primary-button">{settingsSaved ? "Settings saved" : "Save settings"}</button></form></section>}
      </main>

      {productModal && <AdminProductForm initialProduct={productModal.product} categories={[...new Set([...products.map((product) => product.category), "Electronics", "Fashion", "Home & Living", "Accessories", "Beauty"])]} onClose={() => setProductModal(null)} onSave={saveProduct} />}
      {viewProduct && <ProductPreview product={viewProduct} onClose={() => setViewProduct(null)} />}
    </div>
  );
}

function StatusBadge({ status }) {
  return <span className={`admin-status-badge status-${status.toLowerCase()}`}>{status}</span>;
}

function ProductsTable({ products, onView, onEdit, onDelete }) {
  if (!products.length) return <EmptyTable>No products match this search.</EmptyTable>;
  return <table className="admin-table"><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Rating</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead><tbody>{products.map((product) => <tr key={product.id}><td><div className="admin-product-cell"><img src={imageUrl(product.image, 100, 100)} alt="" /><span><strong>{product.name}</strong><small>{product.badge}</small></span></div></td><td>{product.category}</td><td>{formatPrice(product.price)}{product.oldPrice && <small className="admin-old-price">{formatPrice(product.oldPrice)}</small>}</td><td>★ {product.rating.toFixed(1)}</td><td>{product.stock}</td><td><StatusBadge status={product.stock === 0 ? "Out of stock" : product.stock <= 5 ? "Low stock" : "Active"} /></td><td><div className="admin-row-actions"><button type="button" onClick={() => onView(product)}>View</button><button type="button" onClick={() => onEdit(product)}>Edit</button><button type="button" className="danger" onClick={() => onDelete(product)}>Delete</button></div></td></tr>)}</tbody></table>;
}

function InventoryTable({ products, threshold }) {
  if (!products.length) return <EmptyTable>No products match this search.</EmptyTable>;
  return <table className="admin-table"><thead><tr><th>Product</th><th>Category</th><th>Available</th><th>Inventory status</th></tr></thead><tbody>{products.map((product) => <tr key={product.id}><td><div className="admin-product-cell"><img src={imageUrl(product.image, 100, 100)} alt="" /><span><strong>{product.name}</strong><small>SKU · {product.id}</small></span></div></td><td>{product.category}</td><td><strong>{product.stock}</strong> units</td><td><StatusBadge status={product.stock === 0 ? "Out of stock" : product.stock <= threshold ? "Low stock" : "In stock"} /></td></tr>)}</tbody></table>;
}

function OrdersTable({ orders, updatingOrderId, onStatusChange }) {
  if (!orders.length) return <EmptyTable>No orders match these filters.</EmptyTable>;
  return <table className="admin-table"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Payment</th><th>Total</th><th>Status</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id}><td><strong className="admin-order-id">{order.id}</strong><small className="admin-order-items">{order.items?.length || 0} line items</small></td><td>{order.customer?.fullName || "Customer"}<small className="admin-order-items">{order.customer?.email || ""}</small></td><td>{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : "—"}</td><td>{order.paymentMethod || "Cash on Delivery"}</td><td><strong>{formatPrice(Number(order.total || 0))}</strong></td><td><select className="admin-status-select" value={order.status || "Processing"} disabled={updatingOrderId === order.id} onChange={(event) => onStatusChange(order.id, event.target.value)} aria-label={`Update status for order ${order.id}`}>{orderStatuses.map((status) => <option key={status}>{status}</option>)}</select></td></tr>)}</tbody></table>;
}

function CustomersTable({ customers, orders, ordersUnavailable = false }) {
  if (!customers.length) return <EmptyTable>No registered customers yet.</EmptyTable>;
  return <table className="admin-table"><thead><tr><th>Customer</th><th>Email</th><th>Phone</th><th>Orders</th><th>Joined</th></tr></thead><tbody>{customers.map((customer) => <tr key={customer.id}><td><div className="admin-customer-cell"><span>{customer.name.slice(0, 1).toUpperCase()}</span><strong>{customer.name}</strong></div></td><td>{customer.email}</td><td>{customer.phone || "—"}</td><td>{ordersUnavailable ? "—" : orders.filter((order) => order.userId === customer.id).length}</td><td>{customer.createdAt ? new Date(customer.createdAt).toLocaleDateString() : "—"}</td></tr>)}</tbody></table>;
}
