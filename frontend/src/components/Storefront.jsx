import { useState } from "react";
import { Link } from "react-router-dom";
import { formatPrice, imageUrl } from "../data/products";

export function Icon({ name, size = 20, className = "" }) {
  const paths = {
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m16 16 4 4" />
      </>
    ),
    bag: (
      <>
        <path d="M5 8h14l1 13H4L5 8Z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </>
    ),
    close: (
      <>
        <path d="m6 6 12 12M18 6 6 18" />
      </>
    ),
    plus: (
      <>
        <path d="M12 5v14M5 12h14" />
      </>
    ),
    minus: <path d="M5 12h14" />,
    arrow: (
      <>
        <path d="M5 12h14M13 6l6 6-6 6" />
      </>
    ),
    chevron: <path d="m9 18 6-6-6-6" />,
    star: (
      <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />
    ),
    menu: (
      <>
        <path d="M4 7h16M4 12h16M4 17h16" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    truck: (
      <>
        <path d="M3 6h11v12H3zM14 10h4l3 3v5h-7z" />
        <circle cx="7.5" cy="18" r="1.5" />
        <circle cx="17.5" cy="18" r="1.5" />
      </>
    ),
    shield: (
      <>
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
  };
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

export function ProductImage({ product, className = "" }) {
  const [failed, setFailed] = useState(!product.image);
  return (
    <div className={`product-image ${className}`}>
      {failed ? (
        <div className="image-fallback" aria-label={product.imageAlt}>
          <span>SS</span>
        </div>
      ) : (
        <img
          src={imageUrl(product.image, 720, 720)}
          alt={product.imageAlt}
          loading="lazy"
          width="720"
          height="720"
          style={{ objectPosition: product.imagePosition || "50% 50%" }}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

export function AnnouncementBar() {
  return (
    <div className="announcement">
      <span>Considered finds, delivered with care</span>
      <span className="announcement-divider">✳</span>
      <span>Free shipping on orders over $75</span>
    </div>
  );
}

export function Header({
  query,
  onQueryChange,
  cartCount,
  user,
  onCartOpen,
  onAuthOpen,
  onLogout,
  onSearchSubmit,
  onShopClick,
  onHomeClick,
  onSectionClick,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="site-header">
      <div className="header-inner">
        <button
          className="mobile-menu icon-button"
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <Icon name={menuOpen ? "close" : "menu"} size={22} />
        </button>
        <a
          className="brand"
          href="#home"
          aria-label="ShopSphere home"
          onClick={onHomeClick}
        >
          <span className="brand-mark">
            S<span>.</span>
          </span>
          <span>ShopSphere</span>
        </a>
        <nav
          className={`main-nav ${menuOpen ? "is-open" : ""}`}
          aria-label="Main navigation"
          onClick={() => setMenuOpen(false)}
        >
          <a className="nav-active" href="#home" onClick={onHomeClick}>
            Home
          </a>
          <a href="#shop" onClick={onShopClick}>
            Shop
          </a>
          <a
            href="#categories"
            onClick={(event) => onSectionClick(event, "categories")}
          >
            Categories
          </a>
          <a href="#about" onClick={(event) => onSectionClick(event, "about")}>
            About
          </a>
          <div className="mobile-auth-actions">
            {user ? (
              <>
                <span className="mobile-user-name">Hi, {user.name}</span>
                <Link to="/orders">Orders</Link>
                {user.role === "ADMIN" && <Link to="/admin">Admin</Link>}
                <button type="button" onClick={onLogout}>Log out</button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => onAuthOpen("Log in")}>Log in</button>
                <button type="button" onClick={() => onAuthOpen("Create an account")}>Sign up</button>
              </>
            )}
          </div>
        </nav>
        <form className="search-box" role="search" onSubmit={onSearchSubmit}>
          <Icon name="search" size={18} />
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search products..."
            aria-label="Search products"
          />
        </form>
        <div className="header-actions">
          {user ? (
            <>
              <span className="header-user-name">Hi, {user.name}</span>
              <Link className="admin-shortcut" to="/orders">Orders</Link>
              {user.role === "ADMIN" && (
                <Link className="admin-shortcut" to="/admin">Admin</Link>
              )}
              <button type="button" className="text-button logout-button" onClick={onLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="text-button login-button"
                onClick={() => onAuthOpen("Log in")}
              >
                Log in
              </button>
              <button
                type="button"
                className="button button-small sign-up-button"
                onClick={() => onAuthOpen("Create an account")}
              >
                Sign up
              </button>
            </>
          )}
          <button
            type="button"
            className="cart-button"
            onClick={onCartOpen}
            aria-label={`Open shopping bag, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
          >
            <Icon name="bag" size={21} />
            <span className="cart-label">Bag</span>
            <span className="cart-count">{cartCount}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export function Hero({ onShopClick }) {
  return (
    <section className="hero-section" id="home">
      <div className="hero-copy">
        <div className="eyebrow">
          <span className="eyebrow-line" /> THE GOOD FINDS EDITION{" "}
          <span>NO. 04</span>
        </div>
        <h1>
          Discover Products <em>You'll Love</em>
        </h1>
        <p>
          Thoughtful everyday essentials, one-of-a-kind finds, and little things
          that make life feel more you.
        </p>
        <div className="hero-actions">
          <a className="button button-dark" href="#shop" onClick={onShopClick}>
            Shop Now <Icon name="arrow" size={18} />
          </a>
          <span className="hero-note">A little more joy, every day.</span>
        </div>
        <div className="hero-proof">
          <div className="avatar-stack">
            <span>J</span>
            <span>M</span>
            <span>A</span>
            <span>+</span>
          </div>
          <div>
            <div className="proof-stars">★★★★★</div>
            <span>Loved by 12,000+ curious shoppers</span>
          </div>
        </div>
      </div>
      <div
        className="hero-art"
        aria-label="Beautifully styled home and lifestyle products"
      >
        <div className="hero-photo">
          <img
            src={imageUrl("photo-1600210492486-724fe5c67fb0", 1200)}
            alt="Sunlit, thoughtfully styled living room"
            fetchPriority="high"
          />
        </div>
        <div className="hero-sticker">
          <span>THE EVERYDAY</span>
          <strong>EDIT</strong>
          <span>CURATED FOR YOU</span>
        </div>
        <div className="hero-caption">
          <span className="caption-dot" /> Good things live here <span>↗</span>
        </div>
        <div className="hero-decor hero-decor-one" />
        <div className="hero-decor hero-decor-two" />
      </div>
    </section>
  );
}

export function CategorySection({ categories, activeCategory, onSelect }) {
  return (
    <section className="category-section section-wrap" id="categories">
      <div className="section-heading compact-heading">
        <div>
          <span className="eyebrow">A WORLD OF GOOD THINGS</span>
          <h2>
            Find your next <em>favorite.</em>
          </h2>
        </div>
        <button
          className={`link-button ${activeCategory === "All" ? "selected" : ""}`}
          onClick={() => onSelect("All")}
        >
          Explore all <Icon name="arrow" size={17} />
        </button>
      </div>
      <div className="category-grid">
        {categories.map((category, index) => (
          <button
            className={`category-card ${activeCategory === category.name ? "active" : ""}`}
            key={category.name}
            onClick={() => onSelect(category.name)}
            aria-pressed={activeCategory === category.name}
          >
            <span className="category-image">
              <img src={imageUrl(category.image, 520)} alt="" loading="lazy" />
              <span className="category-number">0{index + 1}</span>
              <span className="category-arrow">
                <Icon name="arrow" size={17} />
              </span>
            </span>
            <span className="category-title">{category.name}</span>
            <span className="category-subtitle">{category.count}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function ProductCard({ product, onAdd, onDetails }) {
  return (
    <article className="product-card">
      <div className={`product-visual ${product.color}`}>
        <ProductImage product={product} />
        <span className="product-badge">{product.badge}</span>
        <button
          type="button"
          className="quick-add"
          onClick={() => onAdd(product)}
          aria-label={`Add ${product.name} to bag`}
        >
          <Icon name="plus" size={19} />
        </button>
      </div>
      <div className="product-info">
        <div className="product-meta">
          <span>{product.category}</span>
          <span className="rating">
            <Icon name="star" size={13} /> {product.rating}{" "}
            <span className="review-count">({product.reviews})</span>
          </span>
        </div>
        <button
          type="button"
          className="product-name"
          onClick={() => onDetails(product)}
        >
          {product.name}
        </button>
        <div className="product-bottom">
          <div className="price-line">
            <span className="current-price">{formatPrice(product.price)}</span>
            {product.oldPrice && (
              <span className="old-price">{formatPrice(product.oldPrice)}</span>
            )}
          </div>
          <button
            type="button"
            className="details-link"
            onClick={() => onDetails(product)}
          >
            View details <Icon name="chevron" size={14} />
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductSection({
  products,
  category,
  query,
  onAdd,
  onDetails,
  loading = false,
  error = "",
  onRetry,
  title = "The good stuff",
  subtitle = "YOUR NEW EVERYDAY FAVORITES",
  id = "shop",
}) {
  const heading = category !== "All" ? category : title;
  return (
    <section className="product-section section-wrap" id={id}>
      <div className="section-heading product-heading">
        <div>
          <span className="eyebrow">
            {category !== "All" ? "SHOP BY CATEGORY" : subtitle}
          </span>
          <h2>
            {heading === "The good stuff" ? (
              <>
                The good <em>stuff.</em>
              </>
            ) : (
              heading
            )}
          </h2>
          <p>
            {query
              ? `Showing matches for “${query}”`
              : category !== "All"
                ? `A few favorites from ${category.toLowerCase()}.`
                : "Pieces with purpose, picked just for you."}
          </p>
        </div>
        <span className="product-count">
          {products.length.toString().padStart(2, "0")} PIECES
        </span>
      </div>
      {loading ? (
        <div className="product-load-state" role="status">Loading the latest finds…</div>
      ) : error ? (
        <div className="product-load-state product-load-error" role="alert">
          <strong>We couldn’t load the shop right now.</strong>
          <span>{error}</span>
          <button type="button" className="link-button" onClick={onRetry}>Try again</button>
        </div>
      ) : products.length ? (
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAdd={onAdd}
              onDetails={onDetails}
            />
          ))}
        </div>
      ) : (
        <div className="empty-results">
          <span className="empty-icon">⌕</span>
          <h3>No finds just yet</h3>
          <p>Try a different search or explore all of our thoughtful finds.</p>
        </div>
      )}
    </section>
  );
}

export function OfferBanner({ onShopClick }) {
  return (
    <section className="offer-wrap section-wrap">
      <div className="offer-banner">
        <div className="offer-art">
          <img
            src={imageUrl("photo-1490312278390-ab64016e0aa9", 900)}
            alt="Artisan ceramic pieces styled for a calm home"
            loading="lazy"
          />
          <span className="offer-art-label">
            THE SLOW LIVING SERIES · VOL 01
          </span>
        </div>
        <div className="offer-copy">
          <span className="eyebrow">A LITTLE SOMETHING EXTRA</span>
          <h2>
            Good things
            <br />
            come <em>around.</em>
          </h2>
          <p>
            Enjoy 15% off your first order. A lovely excuse to find something
            you’ll keep close.
          </p>
          <a className="button button-dark" href="#shop" onClick={onShopClick}>
            Take 15% off <Icon name="arrow" size={18} />
          </a>
          <span className="offer-code">
            Use code <strong>HELLO15</strong> at checkout
          </span>
        </div>
        <span className="offer-sparkle">✳</span>
      </div>
    </section>
  );
}

export function BestSellers({ products, onAdd, onDetails, onShopClick }) {
  return (
    <section className="best-section section-wrap" id="bestsellers">
      <div className="section-heading product-heading">
        <div>
          <span className="eyebrow">THE CROWD-PLEASERS</span>
          <h2>
            Most <em>loved.</em>
          </h2>
          <p>A few things our community can’t stop talking about.</p>
        </div>
        <a className="link-button" href="#shop" onClick={onShopClick}>
          Shop all favorites <Icon name="arrow" size={17} />
        </a>
      </div>
      <div className="product-grid">
        {products.map((product) => (
          <ProductCard
            key={`best-${product.id}`}
            product={product}
            onAdd={onAdd}
            onDetails={onDetails}
          />
        ))}
      </div>
    </section>
  );
}

export function Newsletter({ onMessage }) {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  function handleSubmit(event) {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      onMessage("Please enter a valid email address.", "error");
      return;
    }
    setSubmitted(true);
    onMessage("You’re on the list. Keep an eye on your inbox!", "success");
  }
  return (
    <section className="newsletter-section" id="about">
      <div className="newsletter-inner">
        <div className="newsletter-stamp">
          <span>GOOD MAIL</span>
          <strong>✳</strong>
          <span>ONLY, PLEASE</span>
        </div>
        <div className="newsletter-copy">
          <span className="eyebrow">A NOTE FROM US TO YOU</span>
          <h2>
            A little joy in
            <br />
            <em>your inbox.</em>
          </h2>
          <p>
            New finds, thoughtful stories, and a treat for your first order.
            Never the noise.
          </p>
        </div>
        <form className="newsletter-form" onSubmit={handleSubmit}>
          <label htmlFor="newsletter-email">Your email address</label>
          <div className="newsletter-input">
            <input
              id="newsletter-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              disabled={submitted}
            />
            <button
              type="submit"
              aria-label="Subscribe to newsletter"
              disabled={submitted}
            >
              <Icon name={submitted ? "check" : "arrow"} size={20} />
            </button>
          </div>
          <span className="newsletter-privacy">
            By subscribing, you agree to our very occasional good news.
            Unsubscribe anytime.
          </span>
        </form>
      </div>
    </section>
  );
}

export function Footer({ onShopClick, onHomeClick, onSectionClick }) {
  return (
    <footer className="site-footer">
      <div className="footer-main section-wrap">
        <div className="footer-brand">
          <a className="brand" href="#home" onClick={onHomeClick}>
            <span className="brand-mark">
              S<span>.</span>
            </span>
            <span>ShopSphere</span>
          </a>
          <p>
            Thoughtfully found. Happily kept.
            <br />A little more joy in the everyday.
          </p>
          <div className="social-links">
            <a
              href="https://www.instagram.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
            >
              ig
            </a>
            <a
              href="https://www.pinterest.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Pinterest"
            >
              p
            </a>
            <a
              href="https://www.tiktok.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="TikTok"
            >
              tk
            </a>
          </div>
        </div>
        <div className="footer-links">
          <div>
            <strong>EXPLORE</strong>
            <a href="#shop" onClick={onShopClick}>
              Shop all
            </a>
            <a
              href="#categories"
              onClick={(event) => onSectionClick(event, "categories")}
            >
              Categories
            </a>
            <a
              href="#bestsellers"
              onClick={(event) => onSectionClick(event, "bestsellers")}
            >
              Best sellers
            </a>
            <a
              href="#about"
              onClick={(event) => onSectionClick(event, "about")}
            >
              Our story
            </a>
          </div>
          <div>
            <strong>HERE TO HELP</strong>
            <a href="mailto:hello@shopsphere.example">Contact us</a>
            <a href="mailto:hello@shopsphere.example?subject=Shipping">
              Shipping & returns
            </a>
            <a href="mailto:hello@shopsphere.example?subject=FAQ">FAQs</a>
            <a href="mailto:hello@shopsphere.example?subject=Privacy">
              Privacy
            </a>
          </div>
        </div>
        <div className="footer-note">
          <span>GOOD THINGS, GOOD PEOPLE</span>
          <p>Every choice, a little more considered.</p>
          <Icon name="arrow" size={20} />
        </div>
      </div>
      <div className="footer-bottom section-wrap">
        <span>© 2026 ShopSphere Studio. All the good things reserved.</span>
        <span>Made with care, for the curious.</span>
        <a href="#home" onClick={onHomeClick}>
          Back to top ↑
        </a>
      </div>
    </footer>
  );
}

export function ProductModal({ product, onClose, onAdd }) {
  if (!product) return null;
  return (
    <div
      className="overlay modal-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="product-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <button
          className="modal-close icon-button"
          type="button"
          onClick={onClose}
          aria-label="Close product details"
        >
          <Icon name="close" />
        </button>
        <div className={`modal-image ${product.color}`}>
          <ProductImage product={product} />
        </div>
        <div className="modal-copy">
          <span className="eyebrow">
            {product.category} · {product.badge}
          </span>
          <h2 id="modal-title">{product.name}</h2>
          <div className="modal-rating">
            <span className="proof-stars">★★★★★</span> {product.rating}{" "}
            <span>({product.reviews} reviews)</span>
          </div>
          <div className="modal-price">
            {formatPrice(product.price)}{" "}
            {product.oldPrice && <del>{formatPrice(product.oldPrice)}</del>}
          </div>
          <p>{product.description}</p>
          <div className="modal-perks">
            <span>
              <Icon name="truck" size={18} /> Free shipping over $75
            </span>
            <span>
              <Icon name="shield" size={18} /> Thoughtfully made
            </span>
          </div>
          <button
            className="button button-dark modal-add"
            type="button"
            onClick={() => onAdd(product)}
          >
            Add to bag <Icon name="bag" size={18} />
          </button>
          <span className="stock-note">
            A few good ones left — {product.stock} in stock
          </span>
        </div>
      </section>
    </div>
  );
}

export function CartDrawer({
  isOpen,
  items,
  onClose,
  onQuantityChange,
  onRemove,
  onCheckout,
}) {
  if (!isOpen) return null;
  const entries = Object.values(items);
  const total = entries.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );
  return (
    <div
      className="overlay drawer-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside
        className="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
      >
        <div className="drawer-header">
          <div>
            <span className="eyebrow">YOUR GOOD FINDS</span>
            <h2 id="cart-title">
              Your bag{" "}
              <span>
                ({entries.reduce((sum, item) => sum + item.quantity, 0)})
              </span>
            </h2>
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
          >
            <Icon name="close" />
          </button>
        </div>
        {entries.length ? (
          <>
            <div className="drawer-items">
              {entries.map(({ product, quantity }) => (
                <article className="cart-item" key={product.id}>
                  <div className="cart-item-image">
                    <ProductImage product={product} />
                  </div>
                  <div className="cart-item-info">
                    <span className="cart-item-category">
                      {product.category}
                    </span>
                    <h3>{product.name}</h3>
                    <strong>{formatPrice(product.price)}</strong>
                    <div className="quantity-control">
                      <button
                        type="button"
                        aria-label={`Decrease ${product.name} quantity`}
                        disabled={quantity <= 1}
                        onClick={() => onQuantityChange(product, quantity - 1)}
                      >
                        <Icon name="minus" size={14} />
                      </button>
                      <span aria-live="polite">{quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${product.name} quantity`}
                        disabled={quantity >= product.stock}
                        onClick={() => onQuantityChange(product, quantity + 1)}
                      >
                        <Icon name="plus" size={14} />
                      </button>
                      <button
                        type="button"
                        className="remove-item"
                        onClick={() => onRemove(product)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <strong className="cart-line-total">
                    {formatPrice(product.price * quantity)}
                  </strong>
                </article>
              ))}
            </div>
            <div className="drawer-summary">
              <div className="shipping-note">
                <Icon name="truck" size={18} />
                <span>
                  {total >= 75
                    ? "You’ve unlocked complimentary shipping."
                    : `You’re ${formatPrice(75 - total)} away from free shipping.`}
                </span>
              </div>
              <div className="subtotal">
                <span>Subtotal</span>
                <strong>{formatPrice(total)}</strong>
              </div>
              <p>
                Shipping and any applicable taxes are calculated at checkout.
              </p>
              <button
                className="button button-dark checkout-button"
                type="button"
                onClick={onCheckout}
              >
                Continue to checkout <Icon name="arrow" size={18} />
              </button>
            </div>
          </>
        ) : (
          <div className="empty-cart">
            <div className="empty-bag">
              <Icon name="bag" size={26} />
            </div>
            <h3>Your bag is taking a breather.</h3>
            <p>Find something lovely to bring home.</p>
            <button
              className="button button-dark"
              type="button"
              onClick={onClose}
            >
              Explore the shop <Icon name="arrow" size={17} />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

export function Toast({ message, type, onClose }) {
  if (!message) return null;
  return (
    <div className={`toast toast-${type || "success"}`} role="status">
      <span className="toast-check">
        <Icon name={type === "error" ? "close" : "check"} size={17} />
      </span>
      <span>{message}</span>
      <button
        className="toast-close"
        type="button"
        onClick={onClose}
        aria-label="Dismiss message"
      >
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}

export function AuthNotice({ mode, onClose }) {
  if (!mode) return null;
  return (
    <div
      className="overlay modal-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
      >
        <button
          className="modal-close icon-button"
          type="button"
          onClick={onClose}
          aria-label="Close"
        >
          <Icon name="close" />
        </button>
        <span className="auth-mark">
          S<span>.</span>
        </span>
        <span className="eyebrow">GOOD TO SEE YOU</span>
        <h2 id="auth-title">{mode}</h2>
        <p>
          Accounts are coming soon. For now, explore the good finds without
          signing in.
        </p>
        <button className="button button-dark" type="button" onClick={onClose}>
          Keep exploring <Icon name="arrow" size={18} />
        </button>
      </section>
    </div>
  );
}
