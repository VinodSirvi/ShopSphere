import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import "./App.css";
import { categories } from "./data/products";
import {
  createProduct as createBackendProduct,
  deleteProduct as deleteBackendProduct,
  fetchProducts,
  updateProduct as updateBackendProduct,
} from "./services/productApi";
import {
  addCartItem,
  getCart,
  mergeGuestCart,
  removeCartItem,
  updateCartItem,
} from "./services/cartApi";
import {
  getAdminOrders,
  updateOrderStatus as updateBackendOrderStatus,
} from "./services/orderApi";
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
import OrderHistoryPage from "./pages/OrderHistoryPage";
import AuthPage from "./pages/AuthPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import {
  fetchAdminCustomers,
  fetchCurrentUser,
  logoutUser,
} from "./services/authApi";

const GUEST_CART_KEY = "shopsphere-cart";

function readSavedCart() {
  try {
    const savedCart = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || "{}");
    return savedCart && typeof savedCart === "object" && !Array.isArray(savedCart)
      ? savedCart
      : {};
  } catch {
    return {};
  }
}

function cartResponseToMap(cartResponse) {
  return (cartResponse?.items || []).reduce((acc, item) => {
    acc[item.product.id] = {
      product: item.product,
      quantity: item.quantity,
    };
    return acc;
  }, {});
}

function extractGuestMergeItems(currentCart, catalog) {
  const inMemoryEntries = Object.values(currentCart);
  if (inMemoryEntries.length > 0) {
    return inMemoryEntries
      .map((item) => ({
        productId: item.product?.apiId,
        quantity: item.quantity,
      }))
      .filter(
        (item) =>
          Number.isInteger(item.productId) &&
          item.productId > 0 &&
          Number.isInteger(item.quantity) &&
          item.quantity >= 1,
      );
  }

  const savedCart = readSavedCart();
  return Object.entries(savedCart)
    .map(([productId, item]) => {
      const quantity = item && typeof item === "object" ? item.quantity : item;
      const savedApiId =
        item && typeof item === "object" && Number.isInteger(item.apiId)
          ? item.apiId
          : null;
      const matched = catalog.find(
        (candidate) =>
          candidate.id === productId ||
          (savedApiId != null && candidate.apiId === savedApiId),
      );
      return {
        productId: matched?.apiId ?? savedApiId,
        quantity,
      };
    })
    .filter(
      (item) =>
        Number.isInteger(item.productId) &&
        item.productId > 0 &&
        Number.isInteger(item.quantity) &&
        item.quantity >= 1,
    );
}

function reconcileCart(currentCart, apiProducts, savedCart = null) {
  const nextCart = {};
  if (savedCart) {
    Object.entries(savedCart).forEach(([productId, item]) => {
      const product = apiProducts.find((candidate) => candidate.id === productId);
      const quantity = item && typeof item === "object" ? item.quantity : item;
      if (
        product &&
        Number.isInteger(quantity) &&
        quantity >= 1 &&
        product.stock >= 1
      ) {
        nextCart[product.id] = {
          product,
          quantity: Math.min(quantity, product.stock),
        };
      }
    });
  }
  Object.values(currentCart).forEach((item) => {
    const matchingProduct = apiProducts.find(
      (product) =>
        (product.apiId != null && product.apiId === item.product.apiId) ||
        product.id === item.product.id ||
        product.name.toLowerCase() === item.product.name.toLowerCase(),
    );
    if (!matchingProduct || matchingProduct.stock < 1) return;
    nextCart[matchingProduct.id] = {
      product: matchingProduct,
      quantity: Math.min(item.quantity, matchingProduct.stock),
    };
  });
  return nextCart;
}

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [productList, setProductList] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");
  const [productsReady, setProductsReady] = useState(false);
  const [cart, setCart] = useState({});
  const [guestCartHydrated, setGuestCartHydrated] = useState(false);
  const guestCartHydratedRef = useRef(false);
  const userRef = useRef(null);
  const syncedServerCartUserIdRef = useRef(null);
  const mergedForAuthSessionRef = useRef(false);
  const productsRequestRef = useRef(0);
  const isMountedRef = useRef(true);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [customers, setCustomers] = useState([]);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [customersError, setCustomersError] = useState("");
  const [promoApplied, setPromoApplied] = useState(
    () => localStorage.getItem("shopsphere-promo") === "HELLO15",
  );
  const [toast, setToast] = useState({ message: "", type: "success" });
  const customersRequestRef = useRef(0);
  const ordersRequestRef = useRef(0);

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
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const applyFetchedProducts = useCallback((apiProducts) => {
    setProductList(apiProducts);
    setProductsError("");
    setProductsReady(true);
    if (!userRef.current && guestCartHydratedRef.current) {
      setCart((currentCart) => reconcileCart(currentCart, apiProducts));
    }
  }, []);

  const loadProducts = useCallback(() => {
    const requestId = ++productsRequestRef.current;
    setProductsLoading(true);
    setProductsError("");
    fetchProducts()
      .then((apiProducts) => {
        if (!isMountedRef.current || requestId !== productsRequestRef.current) {
          return;
        }
        applyFetchedProducts(apiProducts);
      })
      .catch((error) => {
        if (!isMountedRef.current || requestId !== productsRequestRef.current) {
          return;
        }
        setProductsError(error.message);
      })
      .finally(() => {
        if (!isMountedRef.current || requestId !== productsRequestRef.current) {
          return;
        }
        setProductsLoading(false);
      });
  }, [applyFetchedProducts]);

  useEffect(() => {
    const requestId = ++productsRequestRef.current;
    let active = true;
    fetchProducts()
      .then((apiProducts) => {
        if (!active || requestId !== productsRequestRef.current) return;
        applyFetchedProducts(apiProducts);
      })
      .catch((error) => {
        if (!active || requestId !== productsRequestRef.current) return;
        setProductsError(error.message);
      })
      .finally(() => {
        if (!active || requestId !== productsRequestRef.current) return;
        setProductsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyFetchedProducts]);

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
    if (authLoading) return undefined;

    if (!user) {
      if (!productsReady || guestCartHydratedRef.current) return undefined;
      guestCartHydratedRef.current = true;
      setCart((currentCart) =>
        reconcileCart(currentCart, productList, readSavedCart()),
      );
      setGuestCartHydrated(true);
      return undefined;
    }

    if (syncedServerCartUserIdRef.current === user.id) {
      return undefined;
    }
    syncedServerCartUserIdRef.current = user.id;

    let active = true;
    getCart()
      .then((serverCart) => {
        if (!active) return;
        setCart(cartResponseToMap(serverCart));
        if (serverCart.notices.length > 0) {
          setToast({ message: serverCart.notices[0], type: "error" });
        }
      })
      .catch((error) => {
        if (!active) return;
        setToast({ message: error.message, type: "error" });
      });

    return () => {
      active = false;
    };
  }, [authLoading, productsReady, productList, user]);

  useEffect(() => {
    if (authLoading || user || !guestCartHydrated) return;
    const storedItems = Object.values(cart).reduce((saved, item) => {
      saved[item.product.id] = {
        quantity: item.quantity,
        ...(item.product.apiId != null ? { apiId: item.product.apiId } : {}),
      };
      return saved;
    }, {});
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(storedItems));
  }, [authLoading, cart, guestCartHydrated, user]);

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then(({ user: currentUser }) => {
        if (!active) return;
        setUser(currentUser);
        if (currentUser?.role === "ADMIN") {
          setCustomersLoading(true);
          setOrdersLoading(true);
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadCustomers = useCallback(() => {
    const requestId = ++customersRequestRef.current;
    setCustomersLoading(true);
    setCustomersError("");
    fetchAdminCustomers()
      .then((apiCustomers) => {
        if (!isMountedRef.current || requestId !== customersRequestRef.current) {
          return;
        }
        setCustomers(apiCustomers);
      })
      .catch((error) => {
        if (!isMountedRef.current || requestId !== customersRequestRef.current) {
          return;
        }
        setCustomersError(error.message);
      })
      .finally(() => {
        if (!isMountedRef.current || requestId !== customersRequestRef.current) {
          return;
        }
        setCustomersLoading(false);
      });
  }, []);

  const loadAdminOrders = useCallback(() => {
    const requestId = ++ordersRequestRef.current;
    setOrdersLoading(true);
    setOrdersError("");
    getAdminOrders()
      .then((apiOrders) => {
        if (!isMountedRef.current || requestId !== ordersRequestRef.current) {
          return;
        }
        setOrders(apiOrders);
      })
      .catch((error) => {
        if (!isMountedRef.current || requestId !== ordersRequestRef.current) {
          return;
        }
        setOrdersError(error.message);
      })
      .finally(() => {
        if (!isMountedRef.current || requestId !== ordersRequestRef.current) {
          return;
        }
        setOrdersLoading(false);
      });
  }, []);

  useEffect(() => {
    if (user?.role !== "ADMIN") return undefined;
    const customerReqId = ++customersRequestRef.current;
    const orderReqId = ++ordersRequestRef.current;
    let active = true;

    fetchAdminCustomers()
      .then((apiCustomers) => {
        if (!active || customerReqId !== customersRequestRef.current) return;
        setCustomers(apiCustomers);
        setCustomersError("");
      })
      .catch((error) => {
        if (!active || customerReqId !== customersRequestRef.current) return;
        setCustomersError(error.message);
      })
      .finally(() => {
        if (!active || customerReqId !== customersRequestRef.current) return;
        setCustomersLoading(false);
      });

    getAdminOrders()
      .then((apiOrders) => {
        if (!active || orderReqId !== ordersRequestRef.current) return;
        setOrders(apiOrders);
        setOrdersError("");
      })
      .catch((error) => {
        if (!active || orderReqId !== ordersRequestRef.current) return;
        setOrdersError(error.message);
      })
      .finally(() => {
        if (!active || orderReqId !== ordersRequestRef.current) return;
        setOrdersLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  function showMessage(message, type = "success") {
    setToast({ message, type });
  }

  async function completeAuthentication(authenticatedUser) {
    userRef.current = authenticatedUser;
    syncedServerCartUserIdRef.current = authenticatedUser?.id ?? null;
    setUser(authenticatedUser);
    if (authenticatedUser?.role === "ADMIN") {
      setCustomersLoading(true);
      setCustomersError("");
      setOrdersLoading(true);
      setOrdersError("");
    } else {
      setCustomers([]);
      setCustomersError("");
      setCustomersLoading(false);
      setOrders([]);
      setOrdersError("");
      setOrdersLoading(false);
    }

    if (authenticatedUser && !mergedForAuthSessionRef.current) {
      mergedForAuthSessionRef.current = true;
      const guestItems = extractGuestMergeItems(cart, productList);
      try {
        const syncedCart =
          guestItems.length > 0
            ? await mergeGuestCart(guestItems)
            : await getCart();
        localStorage.removeItem(GUEST_CART_KEY);
        guestCartHydratedRef.current = false;
        setGuestCartHydrated(false);
        setCart(cartResponseToMap(syncedCart));
        if (syncedCart.notices.length > 0) {
          showMessage(syncedCart.notices[0], "error");
          return;
        }
      } catch (error) {
        showMessage(
          error.message || `Welcome, ${authenticatedUser.name}.`,
          "error",
        );
        return;
      }
    }

    showMessage(`Welcome, ${authenticatedUser.name}.`, "success");
  }

  function reconcileCartWithProduct(updatedProduct) {
    setCart((currentCart) => {
      const currentItem = currentCart[updatedProduct.id] || Object.values(currentCart).find(
        (item) =>
          item.product.apiId != null &&
          item.product.apiId === updatedProduct.apiId,
      );
      if (!currentItem) return currentCart;
      const nextCart = { ...currentCart };
      if (currentItem.product.id !== updatedProduct.id) {
        delete nextCart[currentItem.product.id];
      }
      if (updatedProduct.stock < 1) {
        delete nextCart[updatedProduct.id];
        return nextCart;
      }
      nextCart[updatedProduct.id] = {
        product: updatedProduct,
        quantity: Math.min(currentItem.quantity, updatedProduct.stock),
      };
      return nextCart;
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
      Object.entries(next).forEach(([id, item]) => {
        if (
          id === product.id ||
          (product.apiId != null && item.product.apiId === product.apiId)
        ) {
          delete next[id];
        }
      });
      return next;
    });
  }

  async function logOut() {
    try {
      await logoutUser();
    } catch {
      // Clear local UI state even if the server session is already gone.
    }
    userRef.current = null;
    syncedServerCartUserIdRef.current = null;
    mergedForAuthSessionRef.current = false;
    guestCartHydratedRef.current = true;
    localStorage.removeItem(GUEST_CART_KEY);
    setGuestCartHydrated(true);
    setUser(null);
    setCart({});
    setOrders([]);
    setOrdersError("");
    setOrdersLoading(false);
    setPromoApplied(false);
    setCustomers([]);
    setCustomersError("");
    setCustomersLoading(false);
    showMessage("You’ve been logged out.", "success");
  }

  async function updateAdminOrderStatus(orderNumber, status) {
    const updatedOrder = await updateBackendOrderStatus(orderNumber, status);
    setOrders((current) =>
      current.map((order) =>
        order.orderNumber === updatedOrder.orderNumber ? updatedOrder : order,
      ),
    );
    if (updatedOrder.apiStatus === "CANCELLED") {
      loadProducts();
    }
    return updatedOrder;
  }

  async function addToCart(product, requestedQuantity = 1) {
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

    if (userRef.current) {
      if (product.apiId == null) {
        showMessage("This product cannot be added right now.", "error");
        return false;
      }
      try {
        const updatedCart = await addCartItem(product.apiId, requestedQuantity);
        setCart(cartResponseToMap(updatedCart));
        showMessage(
          `${requestedQuantity} × ${product.name} added to your bag.`,
          "success",
        );
        return true;
      } catch (error) {
        showMessage(error.message, "error");
        return false;
      }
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

  async function changeQuantity(product, quantity) {
    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > product.stock
    ) {
      showMessage(`Choose a quantity between 1 and ${product.stock}.`, "error");
      return;
    }

    if (userRef.current) {
      if (product.apiId == null) return;
      try {
        const updatedCart = await updateCartItem(product.apiId, quantity);
        setCart(cartResponseToMap(updatedCart));
      } catch (error) {
        showMessage(error.message, "error");
      }
      return;
    }

    setCart((currentCart) => ({
      ...currentCart,
      [product.id]: currentCart[product.id]
        ? { product, quantity }
        : currentCart[product.id],
    }));
  }

  async function removeFromCart(product) {
    if (userRef.current) {
      if (product.apiId == null) return;
      try {
        const updatedCart = await removeCartItem(product.apiId);
        setCart(cartResponseToMap(updatedCart));
        showMessage(`${product.name} removed from your bag.`, "success");
      } catch (error) {
        showMessage(error.message, "error");
      }
      return;
    }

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

  function handleOrderCompleted(createdOrder) {
    setCart({});
    setPromoApplied(false);
    localStorage.removeItem(GUEST_CART_KEY);
    if (userRef.current?.role === "ADMIN") {
      setOrders((current) => [createdOrder, ...current]);
    }
    loadProducts();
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
                onRetry={loadProducts}
              />
              <OfferBanner onShopClick={resetShopView} />
              {productList.length > 0 && (
                <BestSellers
                  products={[...productList]
                    .sort((first, second) => second.rating - first.rating)
                    .slice(0, 4)}
                  onAdd={addToCart}
                  onDetails={(product) => navigate(`/product/${product.id}`)}
                  onShopClick={resetShopView}
                />
              )}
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
            authLoading ? (
              <div className="section-wrap product-load-state" role="status">
                Checking your session…
              </div>
            ) : !user ? (
              <Navigate
                to={`/login?redirect=${encodeURIComponent("/admin")}`}
                replace
              />
            ) : user.role !== "ADMIN" ? (
              <div className="order-success-page section-wrap">
                <div className="order-success-card">
                  <span className="eyebrow">ACCESS RESTRICTED</span>
                  <h1>Admin access required.</h1>
                  <p>
                    Your account does not have permission to open the ShopSphere
                    admin dashboard.
                  </p>
                  <Link className="button button-dark" to="/">
                    Back to shopping
                  </Link>
                </div>
              </div>
            ) : (
              <AdminDashboardPage
                products={productList}
                orders={orders}
                ordersLoading={ordersLoading}
                ordersError={ordersError}
                onRetryOrders={loadAdminOrders}
                onUpdateOrderStatus={updateAdminOrderStatus}
                customers={customers}
                customersLoading={customersLoading}
                customersError={customersError}
                onRetryCustomers={loadCustomers}
                productsLoading={productsLoading}
                productsError={productsError}
                onRetryProducts={loadProducts}
                onCreateProduct={createCatalogProduct}
                onUpdateProduct={updateCatalogProduct}
                onDeleteProduct={deleteCatalogProduct}
                user={user}
              />
            )
          }
        />
        <Route
          path="/checkout"
          element={
            authLoading ? (
              <div className="section-wrap product-load-state" role="status">
                Checking your session…
              </div>
            ) : user ? (
              <CheckoutPage
                items={cart}
                user={user}
                promoApplied={promoApplied}
                onOrderCompleted={handleOrderCompleted}
                onRefreshProducts={loadProducts}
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
          path="/orders"
          element={
            authLoading ? (
              <div className="section-wrap product-load-state" role="status">
                Checking your session…
              </div>
            ) : user ? (
              <OrderHistoryPage />
            ) : (
              <Navigate
                to={`/login?redirect=${encodeURIComponent("/orders")}`}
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
        <Route
          path="/order-success/:orderId"
          element={
            authLoading ? (
              <div className="section-wrap product-load-state" role="status">
                Checking your session…
              </div>
            ) : user ? (
              <OrderSuccessPage />
            ) : (
              <Navigate
                to={`/login?redirect=${encodeURIComponent(location.pathname)}`}
                replace
              />
            )
          }
        />
        <Route
          path="/product/:productId"
          element={
            <ProductDetailsPage
              products={productList}
              loading={productsLoading}
              error={productsError}
              onRetryProducts={loadProducts}
              onAddToCart={addToCart}
              onBuyNow={async (product, quantity) => {
                if (await addToCart(product, quantity)) setCartOpen(true);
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
