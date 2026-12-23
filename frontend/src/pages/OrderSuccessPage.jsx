import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { formatPrice } from "../data/products";
import { Icon, ProductImage } from "../components/Storefront";
import { getOrder } from "../services/orderApi";

export default function OrderSuccessRoute() {
  const { orderId } = useParams();
  return <OrderSuccessPage key={orderId} orderId={orderId} />;
}

function OrderSuccessPage({ orderId }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    getOrder(orderId)
      .then((apiOrder) => {
        if (!active) return;
        setOrder(apiOrder);
        setError("");
        setNotFound(false);
      })
      .catch((fetchError) => {
        if (!active) return;
        setOrder(null);
        if (fetchError.status === 404) {
          setNotFound(true);
          setError("");
        } else {
          setNotFound(false);
          setError(fetchError.message || "Could not load your order details.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderId, retryCount]);

  if (loading) {
    return (
      <div className="order-success-page section-wrap">
        <div className="order-success-card" role="status">
          <span className="eyebrow">SHOPSPHERE</span>
          <h1>Loading your order…</h1>
          <p>Fetching your order confirmation from our server.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="order-success-page section-wrap">
        <div className="order-success-card" role="alert">
          <span className="eyebrow">SHOPSPHERE</span>
          <h1>We couldn’t load this order.</h1>
          <p>{error}</p>
          <div className="order-history-actions">
            <button
              type="button"
              className="button button-dark"
              onClick={() => {
                setLoading(true);
                setError("");
                setRetryCount((count) => count + 1);
              }}
            >
              Try again
            </button>
            <Link className="link-button" to="/orders">
              View order history
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !order) {
    return (
      <div className="order-success-page section-wrap">
        <div className="order-success-card">
          <span className="eyebrow">SHOPSPHERE</span>
          <h1>Order details unavailable.</h1>
          <p>This order could not be found for your account.</p>
          <div className="order-history-actions">
            <Link className="button button-dark" to="/orders">
              View my orders <Icon name="arrow" size={18} />
            </Link>
            <Link className="link-button" to="/">
              Continue shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const shippingDetails = order.shippingDetails || order.customer || {};

  return (
    <div className="order-success-page">
      <div className="order-success-card section-wrap">
        <div className="order-success-heading">
          <div className="order-success-icon">
            <Icon name="check" size={28} />
          </div>
          <div>
            <span className="eyebrow">ORDER CONFIRMED</span>
            <h1>Good finds are on their way.</h1>
            <p>
              Thank you, {shippingDetails.fullName || "valued shopper"}. Your
              ShopSphere order has been placed.
            </p>
          </div>
        </div>

        <div className="order-success-meta">
          <div>
            <span>Order ID</span>
            <strong>{order.orderNumber}</strong>
          </div>
          <div>
            <span>Payment</span>
            <strong>{order.paymentMethod}</strong>
          </div>
          <div>
            <span>Status</span>
            <strong>{order.status}</strong>
          </div>
        </div>

        <div className="order-success-layout">
          <section className="order-success-items">
            <span className="eyebrow">ORDER SUMMARY</span>
            {order.items.map((item) => (
              <article className="order-success-item" key={item.id}>
                <div className={`order-success-image ${item.color}`}>
                  <ProductImage product={item} />
                </div>
                <div>
                  <span>{item.category}</span>
                  <h2>{item.name}</h2>
                  <small>Qty {item.quantity}</small>
                </div>
                <strong>{formatPrice(item.lineTotal)}</strong>
              </article>
            ))}
          </section>

          <aside className="order-success-totals">
            <div>
              <span>Subtotal</span>
              <strong>{formatPrice(order.subtotal)}</strong>
            </div>
            <div>
              <span>Shipping</span>
              <strong>
                {order.shipping === 0 ? "Free" : formatPrice(order.shipping)}
              </strong>
            </div>
            <div>
              <span>Discount</span>
              <strong>
                {order.discount > 0
                  ? `−${formatPrice(order.discount)}`
                  : formatPrice(0)}
              </strong>
            </div>
            <div className="order-success-total">
              <span>Total</span>
              <strong>{formatPrice(order.total)}</strong>
            </div>
            <p className="demo-payment-note">
              Order saved to your account. No online payment gateway was charged.
            </p>
            <div className="order-success-actions">
              <Link className="button button-dark" to="/orders">
                View all orders <Icon name="arrow" size={18} />
              </Link>
              <Link className="link-button" to="/">
                Continue shopping
              </Link>
            </div>
          </aside>
        </div>

        <div className="order-success-delivery">
          <span className="eyebrow">DELIVER TO</span>
          <p>
            {shippingDetails.fullName}
            <br />
            {shippingDetails.address}
            <br />
            {shippingDetails.city}, {shippingDetails.state}{" "}
            {shippingDetails.pinCode}
            <br />
            {shippingDetails.country}
          </p>
        </div>
      </div>
    </div>
  );
}
