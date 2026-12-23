import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { formatPrice, imageUrl } from "../data/products";
import { Icon } from "../components/Storefront";

export default function OrderSuccessPage() {
  const { orderId } = useParams();
  const order = useMemo(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("shopsphere-last-order") || "null",
      );
      if (saved?.id === orderId) return saved;
      const orders = JSON.parse(
        localStorage.getItem("shopsphere-orders") || "[]",
      );
      return Array.isArray(orders)
        ? orders.find((item) => item.id === orderId) || null
        : null;
    } catch {
      return null;
    }
  }, [orderId]);

  if (!order) {
    return (
      <div className="order-success-page section-wrap">
        <div className="order-success-card">
          <span className="eyebrow">SHOPSPHERE</span>
          <h1>Order details unavailable.</h1>
          <p>This demo order could not be found on this device.</p>
          <Link className="button button-dark" to="/">
            Continue shopping <Icon name="arrow" size={18} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="order-success-page">
      <div className="order-success-card section-wrap">
        <div className="order-success-heading">
          <div className="order-success-icon">
            <Icon name="check" size={28} />
          </div>
          <div>
            <span className="eyebrow">DEMO ORDER CONFIRMED</span>
            <h1>Good finds are on their way.</h1>
            <p>
              Thank you, {order.customer.fullName}. Your ShopSphere demo order
              has been created.
            </p>
          </div>
        </div>

        <div className="order-success-meta">
          <div>
            <span>Order ID</span>
            <strong>{order.id}</strong>
          </div>
          <div>
            <span>Payment</span>
            <strong>{order.paymentMethod}</strong>
          </div>
          <div>
            <span>Status</span>
            <strong>Demo confirmed</strong>
          </div>
        </div>

        <div className="order-success-layout">
          <section className="order-success-items">
            <span className="eyebrow">ORDER SUMMARY</span>
            {order.items.map((item) => (
              <article className="order-success-item" key={item.id}>
                <div className={`order-success-image ${item.color}`}>
                  <img
                    src={imageUrl(item.image, 240, 240)}
                    alt={item.imageAlt}
                  />
                </div>
                <div>
                  <span>{item.category}</span>
                  <h2>{item.name}</h2>
                  <small>Qty {item.quantity}</small>
                </div>
                <strong>{formatPrice(item.price * item.quantity)}</strong>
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
              This is a demo checkout. No real payment was processed.
            </p>
            <Link className="button button-dark" to="/">
              Continue shopping <Icon name="arrow" size={18} />
            </Link>
          </aside>
        </div>

        <div className="order-success-delivery">
          <span className="eyebrow">DELIVER TO</span>
          <p>
            {order.customer.fullName}
            <br />
            {order.customer.address}
            <br />
            {order.customer.city}, {order.customer.state}{" "}
            {order.customer.pinCode}
            <br />
            {order.customer.country}
          </p>
        </div>
      </div>
    </div>
  );
}
