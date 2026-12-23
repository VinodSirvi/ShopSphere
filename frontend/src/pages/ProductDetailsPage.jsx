import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { formatPrice, imageUrl } from "../data/products";
import { Icon, ProductCard } from "../components/Storefront";

export default function ProductDetailsRoute(props) {
  const { productId } = useParams();
  return <ProductDetailsPage key={productId} {...props} />;
}

function ProductDetailsPage({ products, loading, error, onRetryProducts, onAddToCart, onBuyNow }) {
  const { productId } = useParams();
  const navigate = useNavigate();
  const product = products.find((item) => item.id === productId);
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [productId]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const sameCategory = products.filter(
      (item) => item.category === product.category && item.id !== product.id,
    );
    const others = products.filter(
      (item) => item.category !== product.category && item.id !== product.id,
    );
    return [...sameCategory, ...others].slice(0, 4);
  }, [product, products]);

  if (!product) {
    if (loading) {
      return <div className="details-page section-wrap product-not-found" role="status">Loading product details…</div>;
    }
    if (error) {
      return (
        <div className="details-page section-wrap product-not-found" role="alert">
          <span className="eyebrow">SHOPSPHERE FINDS</span>
          <h1>We couldn’t load this product.</h1>
          <p>{error}</p>
          <button type="button" className="button button-dark" onClick={onRetryProducts}>Try again</button>
        </div>
      );
    }
    return (
      <div className="details-page section-wrap product-not-found">
        <span className="eyebrow">SHOPSPHERE FINDS</span>
        <h1>That good thing couldn’t be found.</h1>
        <p>
          The product link may be outdated or the item may no longer be
          available.
        </p>
        <Link className="button button-dark" to="/">
          Back to shopping <Icon name="arrow" size={18} />
        </Link>
      </div>
    );
  }

  const discount = product.oldPrice
    ? Math.round((1 - product.price / product.oldPrice) * 100)
    : 0;

  const galleryPositions = ["50% 50%", "58% 50%", "50% 62%", "42% 48%"];

  function decreaseQuantity() {
    setQuantity((current) => Math.max(1, current - 1));
  }

  function increaseQuantity() {
    setQuantity((current) => Math.min(product.stock, current + 1));
  }

  function goToCategory() {
    navigate("/");
    window.setTimeout(() => {
      document
        .getElementById("categories")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }

  return (
    <div className="details-page">
      {error && (
        <div className="product-api-warning section-wrap" role="alert">
          The catalog refresh failed. Showing the available product data. {error}
          <button type="button" className="link-button" onClick={onRetryProducts}>Retry</button>
        </div>
      )}
      <div className="details-breadcrumb section-wrap" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <button type="button" onClick={goToCategory}>
          {product.category}
        </button>
        <span>/</span>
        <span aria-current="page">{product.name}</span>
      </div>

      <section className="details-main section-wrap">
        <div className="details-gallery">
          <div className={`details-main-image ${product.color}`}>
            <img
              src={imageUrl(product.image, 1200, 1200)}
              alt={product.imageAlt}
              width="1200"
              height="1200"
              style={{
                objectPosition:
                  galleryPositions[selectedImage] ||
                  product.imagePosition ||
                  "50% 50%",
              }}
            />
            {product.badge && (
              <span className="details-badge">{product.badge}</span>
            )}
          </div>
          <div
            className="details-thumbnails"
            aria-label="Product image gallery"
          >
            {galleryPositions.map((position, index) => (
              <button
                type="button"
                className={`details-thumbnail ${selectedImage === index ? "active" : ""}`}
                key={`${product.id}-${position}`}
                onClick={() => setSelectedImage(index)}
                aria-label={`View product image ${index + 1}`}
                aria-pressed={selectedImage === index}
              >
                <img
                  src={imageUrl(product.image, 240, 240)}
                  alt=""
                  width="240"
                  height="240"
                  style={{ objectPosition: position }}
                />
              </button>
            ))}
          </div>
        </div>

        <div className="details-info">
          <Link className="details-back" to="/">
            ← Back to shopping
          </Link>
          <span className="eyebrow">
            {product.category} · {product.badge}
          </span>
          <h1>{product.name}</h1>
          <div
            className="details-rating"
            aria-label={`${product.rating} out of 5 stars`}
          >
            <span className="proof-stars">★★★★★</span>
            <strong>{product.rating}</strong>
            <span>({product.reviews} reviews)</span>
          </div>
          <div className="details-price-row">
            <strong className="details-price">
              {formatPrice(product.price)}
            </strong>
            {product.oldPrice && <del>{formatPrice(product.oldPrice)}</del>}
            {discount > 0 && (
              <span className="details-discount">Save {discount}%</span>
            )}
          </div>
          <p className="details-description">{product.description}</p>

          <div className="details-stock">
            <span className="stock-dot" />
            <span>
              <strong>In stock</strong> · {product.stock} available
            </span>
          </div>

          <div className="details-actions">
            <div className="details-quantity" aria-label="Quantity selector">
              <button
                type="button"
                onClick={decreaseQuantity}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
              >
                <Icon name="minus" size={16} />
              </button>
              <span aria-live="polite">{quantity}</span>
              <button
                type="button"
                onClick={increaseQuantity}
                disabled={quantity >= product.stock}
                aria-label="Increase quantity"
              >
                <Icon name="plus" size={16} />
              </button>
            </div>
            <button
              type="button"
              className="button button-dark details-add"
              onClick={() => onAddToCart(product, quantity)}
            >
              Add to cart <Icon name="bag" size={18} />
            </button>
            <button
              type="button"
              className="button details-buy"
              onClick={() => onBuyNow(product, quantity)}
            >
              Buy now <Icon name="arrow" size={18} />
            </button>
          </div>

          <div className="details-perks">
            <div>
              <Icon name="truck" size={19} />
              <span>
                <strong>Free shipping</strong>
                <small>On orders over $75</small>
              </span>
            </div>
            <div>
              <Icon name="shield" size={19} />
              <span>
                <strong>Considered quality</strong>
                <small>Selected with care</small>
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="related-products section-wrap">
        <div className="section-heading product-heading">
          <div>
            <span className="eyebrow">YOU MAY ALSO LIKE</span>
            <h2>
              Related <em>good finds.</em>
            </h2>
          </div>
          <Link className="link-button" to="/">
            View all <Icon name="arrow" size={17} />
          </Link>
        </div>
        <div className="product-grid">
          {relatedProducts.map((item) => (
            <ProductCard
              key={item.id}
              product={item}
              onAdd={(related) => onAddToCart(related, 1)}
              onDetails={(related) => navigate(`/product/${related.id}`)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
