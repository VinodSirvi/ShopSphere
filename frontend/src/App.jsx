import { useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import "./App.css";
import { categories, products } from "./data/products";
import {
  createProduct as createBackendProduct,
  deleteProduct as deleteBackendProduct,
  fetchProducts,
  updateProduct as updateBackendProduct,
} from "./services/productApi";
import {
  AnnouncementBar,
  BestSellers,
  CartDrawer,
  CategorySection,
  Footer,
  Header,
  Hero,
  Newsletter,
  OfferBanner,
  ProductSection,
  Toast,
} from "./components/Storefront";
import ProductDetailsPage from "./pages/ProductDetailsPage";
import ShoppingCartPage from "./pages/ShoppingCartPage";
import CheckoutPage from "./pages/CheckoutPage";
import OrderSuccessPage from "./pages/OrderSuccessPage";
import AuthPage from "./pages/AuthPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import {
  clearDemoSession,
  loadDemoCustomers,
  loadDemoSession,
  saveDemoSession,
} from "./auth/demoAuth";

const ORDERS_KEY = "shopsphere-orders";

function loadSavedOrders() {
  try {
    const saved = JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function loadSavedCart(catalog) {
  try {
    const savedCart = JSON.parse(
      localStorage.getItem("shopsphere-cart") || "{}",
    );
    return Object.entries(savedCart).reduce((restored, [productId, item]) => {
      const product = catalog.find((candidate) => candidate.id === productId);
      const quantity = typeof item === "object" ? item.quantity : item;
      if (
        product &&
        Number.isInteger(quantity) &&
        quantity >= 1 &&
        quantity <= product.stock
      ) {
        restored[productId] = { product, quantity };
      }
      return restored;
    }, {});
  } catch {
    return {};
  }
}

function App() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [productList, setProductList] = useState(products);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");
  const [cart, setCart] = useState(() => loadSavedCart(productList));
  const [orders, setOrders] = useState(loadSavedOrders);
  const [cartOpen, setCartOpen] = useState(false);
  const [user, setUser] = useState(loadDemoSession);
  const [promoApplied, setPromoApplied] = useState(
    () => localStorage.getItem("shopsphere-promo") === "HELLO15",
  );
  const [toast, setToast] = useState({ message: "", type: "success" });

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return productList.filter((product) => {
      const matchesCategory =
        activeCategory === "All" || product.category === activeCategory;
      const matchesQuery =
        !normalizedQuery ||
        product.name.toLowerCase().includes(normalizedQuery);
      return matchesCategory && matchesQuery;
    });
  }, [activeCategory, productList, query]);

  const cartCount = Object.values(cart).reduce(
    (count, item) => count + item.quantity,
    0,
  );

  useEffect(() => {
    let active = true;
    fetchProducts()
      .then((apiProducts) => {
        if (!active) return;
        setProductList(apiProducts);
        setProductsError("");
        setCart((currentCart) => {
          const nextCart = {};
          Object.values(currentCart).forEach((item) => {
            const matchingProduct = apiProducts.find(
              (product) =>
                product.id === item.product.id ||
                product.name.toLowerCase() === item.product.name.toLowerCase(),
            );
            const product = matchingProduct || item.product;
            if (product.stock < 1) return;
            nextCart[product.id] = {
              product,
              quantity: Math.min(item.quantity, product.stock),
            };
          });
          return nextCart;
        });
      })
      .catch((error) => {
        if (active) setProductsError(error.message);
      })
      .finally(() => {
        if (active) setProductsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!cartOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setCartOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [cartOpen]);

  useEffect(() => {
    if (!toast.message) return undefined;
    const timeout = window.setTimeout(
      () => setToast({ message: "", type: "success" }),
      3200,
    );
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (promoApplied) localStorage.setItem("shopsphere-promo", "HELLO15");
    else localStorage.removeItem("shopsphere-promo");
  }, [promoApplied]);

  useEffect(() => {
    const storedItems = Object.values(cart).reduce((saved, item) => {
      saved[item.product.id] = { quantity: item.quantity };
      return saved;
    }, {});
    localStorage.setItem("shopsphere-cart", JSON.stringify(storedItems));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  }, [orders]);

  function showMessage(message, type = "success") {
    setToast({ message, type });
  }

  function completeAuthentication(authenticatedUser, remember) {
    saveDemoSession(authenticatedUser, remember);
    setUser(authenticatedUser);
    showMessage(`Welcome, ${authenticatedUser.name}.`, "success");
  }

  function reconcileCartWithProduct(updatedProduct) {
    setCart((currentCart) => {
      const currentItem = currentCart[updatedProduct.id] || Object.values(currentCart).find(
        (item) => item.product.apiId === updatedProduct.apiId,
      );
      if (!currentItem) return currentCart;
      if (updatedProduct.stock < 1) {
        const nextCart = { ...currentCart };
        delete nextCart[currentItem.product.id];
        return nextCart;
      }
      return {
        ...currentCart,
        [updatedProduct.id]: {
          product: updatedProduct,
          quantity: Math.min(currentItem.quantity, updatedProduct.stock),
        },
      };
    });
  }

  async function createCatalogProduct(product) {
    const createdProduct = await createBackendProduct(product);
    setProductList((current) => [createdProduct, ...current]);
    return createdProduct;
  }

  async function updateCatalogProduct(product) {
    const updatedProduct = await updateBackendProduct(product);
    setProductList((current) => current.map((item) =>
      item.apiId === updatedProduct.apiId ? updatedProduct : item,
    ));
    reconcileCartWithProduct(updatedProduct);
    return updatedProduct;
  }

  async function deleteCatalogProduct(product) {
    await deleteBackendProduct(product);
    setProductList((current) => current.filter((item) => item.apiId !== product.apiId));
    setCart((current) => {
      const next = { ...current };
      delete next[product.id];
      return next;
    });
  }

  function saveOrders(nextOrders) {
    setOrders(nextOrders);
  }

  function logOut() {
    clearDemoSession();
    setUser(null);
    showMessage("You’ve been logged out.", "success");
  }

  function addToCart(product, requestedQuantity = 1) {
    if (!Number.isInteger(requestedQuantity) || requestedQuantity < 1) {
      showMessage("Please choose a valid quantity.", "error");
      return false;
    }

    const currentQuantity = cart[product.id]?.quantity || 0;
    if (
      !Number.isInteger(product.stock) ||
      product.stock < 1 ||
      currentQuantity + requestedQuantity > product.stock
    ) {
      showMessage(
        `${product.name} is currently at its available limit.`,
        "error",
      );
      return false;
    }

    setCart((currentCart) => {
      const existingQuantity = currentCart[product.id]?.quantity || 0;
      return {
        ...currentCart,
        [product.id]: {
          product,
          quantity: existingQuantity + requestedQuantity,
        },
      };
    });
    showMessage(
      `${requestedQuantity} × ${product.name} added to your bag.`,
      "success",
    );
    return true;
  }

  function changeQuantity(product, quantity) {
    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > product.stock
    ) {
      showMessage(`Choose a quantity between 1 and ${product.stock}.`, "error");
      return;
    }
    setCart((currentCart) => ({
      ...currentCart,
      [product.id]: currentCart[product.id]
        ? { product, quantity }
        : currentCart[product.id],
    }));
  }

  function removeFromCart(product) {
    setCart((currentCart) => {
      const nextCart = { ...currentCart };
      delete nextCart[product.id];
      return nextCart;
    });
    showMessage(`${product.name} removed from your bag.`, "success");
  }

  function selectCategory(category) {
    setActiveCategory(category);
    if (category === "All") setQuery("");
    document
      .getElementById("shop")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function goHome(event) {
    event?.preventDefault();
    navigate("/");
    window.setTimeout(
      () => window.scrollTo({ top: 0, behavior: "smooth" }),
      50,
    );
  }

  function resetShopView(event) {
    event?.preventDefault();
    setQuery("");
    setActiveCategory("All");
    navigate("/");
    window.setTimeout(() => {
      document
        .getElementById("shop")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }

  function submitSearch(event) {
    event.preventDefault();
    navigate("/");
    window.setTimeout(() => {
      document
        .getElementById("shop")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }

  function goSection(event, sectionId) {
    event?.preventDefault();
    navigate("/");
    window.setTimeout(() => {
      document
        .getElementById(sectionId)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }

  function applyPromo(code) {
    const normalized = code.trim().toUpperCase();
    const valid = normalized === "HELLO15";
    setPromoApplied(valid);
    return valid;
  }

  function placeDemoOrder(customer, paymentMethod) {
    const entries = Object.values(cart);
    if (entries.length === 0) return null;

    const subtotal = entries.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0,
    );
    const discount = promoApplied ? subtotal * 0.15 : 0;
    const shipping = subtotal >= 75 ? 0 : 8.95;
    const total = Math.max(0, subtotal - discount + shipping);
    const orderId = `SS-${globalThis.crypto?.randomUUID?.().slice(0, 8).toUpperCase() || `${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`}`;

    const order = {
      id: orderId,
      createdAt: new Date().toISOString(),
      customer,
      paymentMethod,
      status: "Processing",
      items: entries.map(({ product, quantity }) => ({
        id: product.id,
        name: product.name,
        category: product.category,
        image: product.image,
        imageAlt: product.imageAlt,
        color: product.color,
        price: product.price,
        quantity,
      })),
      subtotal,
      shipping,
      discount,
      total,
    };

    try {
      const nextOrders = [order, ...orders].slice(0, 100);
      localStorage.setItem("shopsphere-last-order", JSON.stringify(order));
      localStorage.setItem(ORDERS_KEY, JSON.stringify(nextOrders));
      setOrders(nextOrders);
    } catch {
      showMessage(
        "We couldn’t save your demo order. Your cart is unchanged; please try again.",
        "error",
      );
      return null;
    }

    setCart({});
    setPromoApplied(false);
    navigate(`/order-success/${orderId}`);
    return order;
  }

  return (
    <>
      <AnnouncementBar />
      <Header
        query={query}
        onQueryChange={setQuery}
        cartCount={cartCount}
        user={user}
        onCartOpen={() => navigate("/cart")}
        onAuthOpen={(mode) => navigate(mode === "Log in" ? "/login" : "/signup")}
        onLogout={logOut}
        onSearchSubmit={submitSearch}
        onShopClick={resetShopView}
        onHomeClick={goHome}
        onSectionClick={goSection}
      />
      <Routes>
        <Route
          path="/"
          element={
            <>
              <Hero onShopClick={resetShopView} />
              <CategorySection
                categories={categories}
                activeCategory={activeCategory}
                onSelect={selectCategory}
              />
              <ProductSection
                products={filteredProducts}
                category={activeCategory}
                query={query}
                onAdd={addToCart}
                onDetails={(product) => navigate(`/product/${product.id}`)}
                loading={productsLoading}
                error={productsError}
                onRetry={() => {
                  setProductsLoading(true);
                  setProductsError("");
                  fetchProducts()
                    .then(setProductList)
                    .catch((error) => setProductsError(error.message))
                    .finally(() => setProductsLoading(false));
                }}
              />
              <OfferBanner onShopClick={resetShopView} />
              <BestSellers
                  products={[...productList]
                  .sort((first, second) => second.rating - first.rating)
                  .slice(0, 4)}
                onAdd={addToCart}
                onDetails={(product) => navigate(`/product/${product.id}`)}
                onShopClick={resetShopView}
              />
              <Newsletter onMessage={showMessage} />
            </>
          }
        />
        <Route
          path="/cart"
          element={
            <ShoppingCartPage
              items={cart}
              onQuantityChange={changeQuantity}
              onRemove={removeFromCart}
              promoApplied={promoApplied}
              onApplyPromo={applyPromo}
            />
          }
        />
        <Route
          path="/admin"
          element={
            <AdminDashboardPage
              products={productList}
              orders={orders}
              customers={loadDemoCustomers()}
              productsLoading={productsLoading}
              productsError={productsError}
              onRetryProducts={() => {
                setProductsLoading(true);
                setProductsError("");
                fetchProducts()
                  .then(setProductList)
                  .catch((error) => setProductsError(error.message))
                  .finally(() => setProductsLoading(false));
              }}
              onCreateProduct={createCatalogProduct}
              onUpdateProduct={updateCatalogProduct}
              onDeleteProduct={deleteCatalogProduct}
              onUpdateOrders={setOrders}
              user={user}
            />
          }
        />
        <Route
          path="/checkout"
          element={
            user ? (
              <CheckoutPage
                items={cart}
                promoApplied={promoApplied}
                onPlaceOrder={placeDemoOrder}
              />
            ) : (
              <Navigate
                to={`/login?redirect=${encodeURIComponent("/checkout")}`}
                replace
              />
            )
          }
        />
        <Route
          path="/login"
          element={<AuthPage mode="login" user={user} onAuthenticated={completeAuthentication} />}
        />
        <Route
          path="/signup"
          element={<AuthPage mode="signup" user={user} onAuthenticated={completeAuthentication} />}
        />
        <Route
          path="/forgot-password"
          element={<AuthPage mode="forgot" user={user} onAuthenticated={completeAuthentication} />}
        />
        <Route path="/order-success/:orderId" element={<OrderSuccessPage />} />
        <Route
          path="/product/:productId"
          element={
            <ProductDetailsPage
              products={productList}
              loading={productsLoading}
              error={productsError}
              onRetryProducts={() => {
                setProductsLoading(true);
                setProductsError("");
                fetchProducts()
                  .then(setProductList)
                  .catch((error) => setProductsError(error.message))
                  .finally(() => setProductsLoading(false));
              }}
              onAddToCart={addToCart}
              onBuyNow={(product, quantity) => {
                if (addToCart(product, quantity)) setCartOpen(true);
              }}
            />
          }
        />
      </Routes>
      <Footer
        onShopClick={resetShopView}
        onHomeClick={goHome}
        onSectionClick={goSection}
      />
      <CartDrawer
        isOpen={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onQuantityChange={changeQuantity}
        onRemove={removeFromCart}
        onCheckout={() => {
          setCartOpen(false);
          navigate("/checkout");
        }}
      />
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: "", type: "success" })}
      />
    </>
  );
}

export default App;
