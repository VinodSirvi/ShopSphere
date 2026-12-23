import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { formatPrice } from "../data/products";
import { Icon, ProductImage } from "../components/Storefront";
import { checkoutOrder } from "../services/orderApi";

function CheckoutField({
  label,
  name,
  value,
  onChange,
  error,
  type = "text",
  placeholder,
  autoComplete,
}) {
  return (
    <label className="checkout-field">
      <span>{label}</span>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
      />
      {error && (
        <small id={`${name}-error`} className="field-error">
          {error}
        </small>
      )}
    </label>
  );
}

export default function CheckoutPage({
  items,
  user,
  promoApplied,
  onOrderCompleted,
  onRefreshProducts,
}) {
  const navigate = useNavigate();
  const entries = useMemo(() => Object.values(items), [items]);
  const [paymentMethod, setPaymentMethod] = useState("Cash on Delivery");
  const [form, setForm] = useState({
    fullName: user?.name || "",
    email: user?.email || "",
    mobile: user?.phone || "",
    address: "",
    city: "",
    state: "",
    pinCode: "",
    country: "India",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const subtotal = entries.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );
  const discount = promoApplied ? subtotal * 0.15 : 0;
  const shipping = entries.length === 0 || subtotal >= 75 ? 0 : 8.95;
  const total = Math.max(0, subtotal - discount + shipping);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: "" }));
    if (submitError) setSubmitError("");
  }

  function validate() {
    const nextErrors = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2)
      nextErrors.fullName = "Enter your full name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim()))
      nextErrors.email = "Enter a valid email address.";
    const mobileDigits = form.mobile.replace(/[^0-9]/g, "");
    if (mobileDigits.length !== 10)
      nextErrors.mobile = "Enter a valid 10-digit mobile number.";
    if (!form.address.trim()) nextErrors.address = "Enter your street address.";
    if (!form.city.trim()) nextErrors.city = "Enter your city.";
    if (!form.state.trim()) nextErrors.state = "Enter your state.";
    if (!/^\d{6}$/.test(form.pinCode.trim()))
      nextErrors.pinCode = "Enter a valid 6-digit PIN code.";
    if (!form.country.trim()) nextErrors.country = "Enter your country.";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function submitOrder(event) {
    event.preventDefault();
    if (entries.length === 0 || submitting) return;
    if (!validate()) {
      document
        .querySelector('.checkout-field input[aria-invalid="true"]')
        ?.focus();
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    try {
      const createdOrder = await checkoutOrder(
        {
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.mobile.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          pinCode: form.pinCode.trim(),
          country: form.country.trim(),
        },
        paymentMethod,
        promoApplied ? "HELLO15" : null,
      );

      onOrderCompleted?.(createdOrder);
      navigate(`/order-success/${encodeURIComponent(createdOrder.orderNumber)}`, {
        replace: true,
      });
    } catch (error) {
      if (error.fieldErrors) {
        const mappedFieldErrors = { ...error.fieldErrors };
        if (mappedFieldErrors.phone && !mappedFieldErrors.mobile) {
          mappedFieldErrors.mobile = mappedFieldErrors.phone;
        }
        setErrors((current) => ({ ...current, ...mappedFieldErrors }));
      }
      setSubmitError(
        error.message || "Could not place your order. Please try again.",
      );
      if (error.status === 409) {
        onRefreshProducts?.();
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (entries.length === 0) {
    return (
      <div className="checkout-empty section-wrap">
        <div className="checkout-mark">
          <Icon name="bag" size={28} />
        </div>
        <span className="eyebrow">CHECKOUT</span>
        <h1>Your bag is empty.</h1>
        <p>Add a good find before continuing to checkout.</p>
        <Link className="button button-dark" to="/">
          Continue shopping <Icon name="arrow" size={18} />
        </Link>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <div className="checkout-page-heading section-wrap">
        <div>
          <span className="eyebrow">SECURE THE GOOD FINDS</span>
          <h1>Checkout</h1>
        </div>
        <Link className="checkout-back-link" to="/cart">
          ← Back to cart
        </Link>
      </div>

      <form
        className="checkout-layout section-wrap"
        onSubmit={submitOrder}
        noValidate
      >
        <div className="checkout-form-column">
          <section className="checkout-form-section">
            <div className="checkout-section-heading">
              <span>01</span>
              <div>
                <span className="eyebrow">CUSTOMER INFORMATION</span>
                <h2>Who are we sending it to?</h2>
              </div>
            </div>
            <div className="checkout-fields-grid">
              <CheckoutField
                label="Full name"
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
                error={errors.fullName}
                placeholder="Aarav Mehta"
                autoComplete="name"
              />
              <CheckoutField
                label="Email address"
                name="email"
                value={form.email}
                onChange={handleChange}
                error={errors.email}
                type="email"
                placeholder="aarav@example.com"
                autoComplete="email"
              />
              <CheckoutField
                label="Mobile number"
                name="mobile"
                value={form.mobile}
                onChange={handleChange}
                error={errors.mobile}
                type="tel"
                placeholder="98765 43210"
                autoComplete="tel"
              />
            </div>
          </section>

          <section className="checkout-form-section">
            <div className="checkout-section-heading">
              <span>02</span>
              <div>
                <span className="eyebrow">DELIVERY ADDRESS</span>
                <h2>Where should it arrive?</h2>
              </div>
            </div>
            <div className="checkout-fields-grid">
              <div className="checkout-field checkout-field-wide">
                <CheckoutField
                  label="House number / street address"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  error={errors.address}
                  placeholder="42, Garden Lane"
                  autoComplete="street-address"
                />
              </div>
              <CheckoutField
                label="City"
                name="city"
                value={form.city}
                onChange={handleChange}
                error={errors.city}
                placeholder="Mumbai"
                autoComplete="address-level2"
              />
              <CheckoutField
                label="State"
                name="state"
                value={form.state}
                onChange={handleChange}
                error={errors.state}
                placeholder="Maharashtra"
                autoComplete="address-level1"
              />
              <CheckoutField
                label="PIN code"
                name="pinCode"
                value={form.pinCode}
                onChange={handleChange}
                error={errors.pinCode}
                type="text"
                placeholder="400001"
                autoComplete="postal-code"
              />
              <CheckoutField
                label="Country"
                name="country"
                value={form.country}
                onChange={handleChange}
                error={errors.country}
                placeholder="India"
                autoComplete="country-name"
              />
            </div>
          </section>

          <section className="checkout-form-section">
            <div className="checkout-section-heading">
              <span>03</span>
              <div>
                <span className="eyebrow">PAYMENT METHOD</span>
                <h2>How would you like to pay?</h2>
              </div>
            </div>
            <div className="payment-options">
              <label
                className={
                  paymentMethod === "Cash on Delivery"
                    ? "payment-option active"
                    : "payment-option"
                }
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="Cash on Delivery"
                  checked={paymentMethod === "Cash on Delivery"}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                />
                <span className="payment-radio" />
                <span className="payment-icon">
                  <Icon name="truck" size={20} />
                </span>
                <span>
                  <strong>Cash on Delivery</strong>
                  <small>Pay when your good finds arrive</small>
                </span>
              </label>
              <label
                className={
                  paymentMethod === "Online Payment (Demo)"
                    ? "payment-option active"
                    : "payment-option"
                }
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="Online Payment (Demo)"
                  checked={paymentMethod === "Online Payment (Demo)"}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                />
                <span className="payment-radio" />
                <span className="payment-icon">
                  <Icon name="shield" size={20} />
                </span>
                <span>
                  <strong>
                    Online Payment <em>Demo</em>
                  </strong>
                  <small>No card details are collected or stored</small>
                </span>
              </label>
            </div>
            {paymentMethod === "Online Payment (Demo)" && (
              <p className="demo-payment-inline">
                Demo mode only — no real payment will be processed.
              </p>
            )}
          </section>
        </div>

        <aside className="checkout-summary">
          <span className="eyebrow">ORDER SUMMARY</span>
          <h2>Your good finds</h2>
          <div className="checkout-summary-items">
            {entries.map(({ product, quantity }) => (
              <article className="checkout-summary-item" key={product.id}>
                <div className={`checkout-summary-image ${product.color}`}>
                  <ProductImage product={product} />
                  <span>{quantity}</span>
                </div>
                <div>
                  <span>{product.category}</span>
                  <h3>{product.name}</h3>
                  <small>Qty {quantity}</small>
                </div>
                <strong>{formatPrice(product.price * quantity)}</strong>
              </article>
            ))}
          </div>
          <div className="checkout-totals">
            <div>
              <span>Subtotal</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>
            <div>
              <span>Shipping</span>
              <strong>{shipping === 0 ? "Free" : formatPrice(shipping)}</strong>
            </div>
            <div>
              <span>Discount</span>
              <strong>
                {discount > 0 ? `−${formatPrice(discount)}` : formatPrice(0)}
              </strong>
            </div>
            <div className="checkout-payable">
              <span>Final payable</span>
              <strong>{formatPrice(total)}</strong>
            </div>
          </div>
          {submitError && (
            <p className="checkout-submit-error" role="alert">
              {submitError}
            </p>
          )}
          <button
            type="submit"
            className="button button-dark checkout-place-order"
            disabled={submitting}
          >
            {submitting ? "Placing order…" : "Place demo order"}{" "}
            {!submitting && <Icon name="arrow" size={18} />}
          </button>
          <p className="checkout-demo-note">
            <Icon name="shield" size={15} /> Demo checkout — no real payment or
            shipment will occur.
          </p>
        </aside>
      </form>
    </div>
  );
}
