import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { formatPrice } from "../data/products";
import { Icon, ProductImage } from "../components/Storefront";

export default function ShoppingCartPage({
  items,
  onQuantityChange,
  onRemove,
  promoApplied,
  onApplyPromo,
}) {
  const navigate = useNavigate();
  const [coupon, setCoupon] = useState("");
  const [couponMessage, setCouponMessage] = useState("");

  const entries = useMemo(() => Object.values(items), [items]);
  const itemCount = entries.reduce((count, item) => count + item.quantity, 0);
  const subtotal = entries.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );
  const shipping = entries.length === 0 || subtotal >= 75 ? 0 : 8.95;
  const discount = promoApplied ? subtotal * 0.15 : 0;
  const total = Math.max(0, subtotal - discount + shipping);

  function applyCoupon(event) {
    event.preventDefault();
    if (onApplyPromo(coupon)) {
      setCouponMessage("HELLO15 applied — 15% off your order.");
    } else {
      setCouponMessage("That code isn’t valid. Try HELLO15.");
    }
  }

  return (
    <div className="cart-page">
      <div className="cart-page-heading section-wrap">
        <div>
          <span className="eyebrow">YOUR GOOD FINDS</span>
          <h1>Shopping Cart</h1>
        </div>
        <span className="cart-page-count">
          {itemCount} {itemCount === 1 ? "item" : "items"}
        </span>
      </div>

      {entries.length === 0 ? (
        <section className="cart-empty-page section-wrap">
          <div className="cart-empty-icon">
            <Icon name="bag" size={30} />
          </div>
          <span className="eyebrow">NOTHING HERE—YET</span>
          <h2>Your bag is waiting for a good find.</h2>
          <p>Explore thoughtful pieces and add something you’ll love.</p>
          <Link
            className="button button-dark"
            to="/"
            onClick={() =>
              window.setTimeout(
                () =>
                  document
                    .getElementById("shop")
                    ?.scrollIntoView({ behavior: "smooth" }),
                50,
              )
            }
          >
            Continue shopping <Icon name="arrow" size={18} />
          </Link>
        </section>
      ) : (
        <div className="cart-page-layout section-wrap">
          <section className="cart-lines" aria-label="Cart items">
            <div className="cart-lines-heading">
              <span>Product</span>
              <span>Price</span>
              <span>Quantity</span>
              <span>Subtotal</span>
            </div>
            {entries.map(({ product, quantity }) => (
              <article className="cart-line" key={product.id}>
                <div className="cart-line-product">
                  <Link
                    className={`cart-line-image ${product.color}`}
                    to={`/product/${product.id}`}
                  >
                    <ProductImage product={product} />
                  </Link>
                  <div>
                    <span className="cart-line-category">
                      {product.category}
                    </span>
                    <Link
                      className="cart-line-name"
                      to={`/product/${product.id}`}
                    >
                      {product.name}
                    </Link>
                    <button
                      type="button"
                      className="cart-remove"
                      onClick={() => onRemove(product)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <strong className="cart-unit-price">
                  {formatPrice(product.price)}
                </strong>
                <div
                  className="cart-quantity"
                  aria-label={`Quantity for ${product.name}`}
                >
                  <button
                    type="button"
                    onClick={() => onQuantityChange(product, quantity - 1)}
                    disabled={quantity <= 1}
                    aria-label={`Decrease ${product.name} quantity`}
                  >
                    <Icon name="minus" size={15} />
                  </button>
                  <span aria-live="polite">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => onQuantityChange(product, quantity + 1)}
                    disabled={quantity >= product.stock}
                    aria-label={`Increase ${product.name} quantity`}
                  >
                    <Icon name="plus" size={15} />
                  </button>
                </div>
                <strong className="cart-line-subtotal">
                  {formatPrice(product.price * quantity)}
                </strong>
              </article>
            ))}
            <Link
              className="cart-continue-link"
              to="/"
              onClick={() =>
                window.setTimeout(
                  () =>
                    document
                      .getElementById("shop")
                      ?.scrollIntoView({ behavior: "smooth" }),
                  50,
                )
              }
            >
              ← Continue shopping
            </Link>
          </section>

          <aside className="cart-order-summary">
            <span className="eyebrow">ORDER SUMMARY</span>
            <h2>Good things, totaled.</h2>
            <div className="summary-lines">
              <div>
                <span>Subtotal</span>
                <strong>{formatPrice(subtotal)}</strong>
              </div>
              <div>
                <span>Shipping</span>
                <strong>
                  {shipping === 0 ? "Free" : formatPrice(shipping)}
                </strong>
              </div>
              <div>
                <span>Discount</span>
                <strong>
                  {promoApplied
                    ? `−${formatPrice(discount)}`
                    : formatPrice(0)}
                </strong>
              </div>
            </div>

            <div className="summary-total">
              <span>Total</span>
              <strong>{formatPrice(total)}</strong>
            </div>

            <button
              type="button"
              className="button button-dark summary-checkout"
              onClick={() => navigate("/checkout")}
            >
              Proceed to checkout <Icon name="arrow" size={18} />
            </button>

            <form className="cart-coupon" onSubmit={applyCoupon}>
              <label htmlFor="cart-coupon">Add a promo code</label>
              <div>
                <input
                  id="cart-coupon"
                  type="text"
                  value={coupon}
                  onChange={(event) => setCoupon(event.target.value)}
                  placeholder="Enter code"
                />
                <button type="submit">Apply</button>
              </div>
              {couponMessage && (
                <p
                  className={
                    promoApplied ? "coupon-success" : "coupon-error"
                  }
                >
                  {couponMessage}
                </p>
              )}
            </form>

            <div className="summary-shipping-note">
              <Icon name="truck" size={18} />
              <span>
                {shipping === 0
                  ? "Complimentary shipping unlocked."
                  : `${formatPrice(75 - subtotal)} away from free shipping.`}
              </span>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
