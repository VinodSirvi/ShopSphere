import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { formatPrice } from "../data/products";
import { Icon, ProductImage } from "../components/Storefront";
import { getMyOrders } from "../services/orderApi";

const ORDER_DATE_FORMATTER = new Intl.DateTimeFormat(undefined, {
  year: "numeric",
  month: "short",
  day: "numeric",
});

function formatOrderDate(createdAt) {
  if (!createdAt) return "—";
  const parsed = new Date(createdAt);
  return Number.isNaN(parsed.getTime()) ? "—" : ORDER_DATE_FORMATTER.format(parsed);
}

export default function OrderHistoryPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    getMyOrders()
      .then((apiOrders) => {
        if (!active) return;
        setOrders(apiOrders);
        setError("");
      })
      .catch((fetchError) => {
        if (!active) return;
        setError(fetchError.message || "Could not load your orders.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retryCount]);

  return (
    <div className="cart-page">
      <div className="cart-page-heading section-wrap">
        <div>
          <span className="eyebrow">YOUR ACCOUNT</span>
          <h1>Order History</h1>
        </div>
        {!loading && !error && (
          <span className="cart-page-count">
            {orders.length} {orders.length === 1 ? "order" : "orders"}
          </span>
        )}
      </div>

      {loading ? (
        <div className="section-wrap product-load-state" role="status">
          Loading your orders…
        </div>
      ) : error ? (
        <div className="section-wrap product-load-state product-load-error" role="alert">
          <strong>We couldn’t load your order history.</strong>
          <span>{error}</span>
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setLoading(true);
              setError("");
              setRetryCount((count) => count + 1);
            }}
          >
            Try again
          </button>
        </div>
      ) : orders.length === 0 ? (
        <section className="cart-empty-page section-wrap">
          <div className="cart-empty-icon">
            <Icon name="bag" size={30} />
          </div>
          <span className="eyebrow">NOTHING ORDERED—YET</span>
          <h2>Your past good finds will appear here.</h2>
          <p>Explore the catalog and place your first order whenever you’re ready.</p>
          <Link className="button button-dark" to="/">
            Start shopping <Icon name="arrow" size={18} />
          </Link>
        </section>
      ) : (
        <div className="orders-history-list section-wrap">
          {orders.map((order) => {
            const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
            const statusSlug = String(order.status || "processing").toLowerCase();
            return (
              <article className="order-success-card order-history-card" key={order.orderNumber}>
                <div className="order-history-header">
                  <div className="order-history-meta">
                    <div>
                      <span>Order</span>
                      <strong>{order.orderNumber}</strong>
                    </div>
                    <div>
                      <span>Placed on</span>
                      <strong>{formatOrderDate(order.createdAt)}</strong>
                    </div>
                    <div>
                      <span>Status</span>
                      <span className={`admin-status-badge status-${statusSlug}`}>
                        {order.status}
                      </span>
                    </div>
                    <div>
                      <span>Total ({itemCount} {itemCount === 1 ? "item" : "items"})</span>
                      <strong className="order-history-total">{formatPrice(order.total)}</strong>
                    </div>
                  </div>
                  <Link
                    className="link-button"
                    to={`/order-success/${encodeURIComponent(order.orderNumber)}`}
                  >
                    View details <Icon name="arrow" size={15} />
                  </Link>
                </div>

                <div className="order-history-items">
                  {order.items.map((item) => (
                    <div className="order-success-item" key={item.id}>
                      <div className={`order-success-image ${item.color}`}>
                        <ProductImage product={item} />
                      </div>
                      <div>
                        <span>{item.category}</span>
                        <h2>{item.name}</h2>
                        <small>
                          Qty {item.quantity} · {formatPrice(item.unitPrice)} each
                        </small>
                      </div>
                      <strong>{formatPrice(item.lineTotal)}</strong>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
