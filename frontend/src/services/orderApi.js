import { products as seedProducts } from "../data/products";
import { API_ORIGIN, authFetch } from "./authApi";

const ORDERS_BASE_URL = `${API_ORIGIN}/api/orders`;
const ADMIN_ORDERS_BASE_URL = `${API_ORIGIN}/api/admin/orders`;

const ORDER_STATUS_LABELS = {
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

const ORDER_STATUS_TO_API = {
  Processing: "PROCESSING",
  PROCESSING: "PROCESSING",
  Shipped: "SHIPPED",
  SHIPPED: "SHIPPED",
  Delivered: "DELIVERED",
  DELIVERED: "DELIVERED",
  Cancelled: "CANCELLED",
  CANCELLED: "CANCELLED",
};

const PAYMENT_METHOD_LABELS = {
  CASH_ON_DELIVERY: "Cash on Delivery",
  ONLINE_DEMO: "Online Payment (Demo)",
};

const PAYMENT_METHOD_TO_API = {
  "Cash on Delivery": "CASH_ON_DELIVERY",
  CASH_ON_DELIVERY: "CASH_ON_DELIVERY",
  "Online Payment (Demo)": "ONLINE_DEMO",
  ONLINE_DEMO: "ONLINE_DEMO",
};

async function request(url, options = {}) {
  let response;
  try {
    response = await authFetch(url, options);
  } catch {
    throw new Error(
      "Could not reach the ShopSphere order API. Check that the backend is running on port 8080 and CORS is enabled.",
    );
  }

  if (!response.ok) {
    let detail = "";
    let fieldErrors = null;
    try {
      const body = await response.json();
      detail = body.message || body.error || "";
      if (body.fieldErrors && typeof body.fieldErrors === "object") {
        fieldErrors = body.fieldErrors;
      }
    } catch {
      detail = await response.text().catch(() => "");
    }
    const error = new Error(detail || `Order API request failed (${response.status}).`);
    error.status = response.status;
    if (fieldErrors) error.fieldErrors = fieldErrors;
    throw error;
  }

  if (response.status === 204) return null;
  return response.json();
}

function normalizeImage(imageUrlValue, fallback) {
  const value = imageUrlValue || fallback || "";
  if (value.startsWith("https://images.unsplash.com/")) {
    return value.replace("https://images.unsplash.com/", "").split("?")[0];
  }
  return value;
}

export function mapOrderItem(item) {
  const seed = seedProducts.find(
    (product) =>
      product.name.toLowerCase() === String(item.productName || "").toLowerCase(),
  );
  const price = Number(item.unitPrice ?? 0);

  return {
    id: item.id,
    productId: item.productId ?? null,
    name: item.productName,
    productName: item.productName,
    category: item.category,
    imageUrl: item.imageUrl || null,
    image: normalizeImage(item.imageUrl, seed?.image),
    imageAlt: seed?.imageAlt || item.productName,
    color: seed?.color || "sand",
    price,
    unitPrice: price,
    quantity: Number(item.quantity ?? 0),
    lineTotal: Number(item.lineTotal ?? 0),
  };
}

export function mapOrderResponse(apiOrder) {
  if (!apiOrder || !apiOrder.orderNumber) {
    throw new Error("The order API returned an unexpected response.");
  }
  const shippingDetails = apiOrder.shippingDetails || {};
  const items = Array.isArray(apiOrder.items)
    ? apiOrder.items.map(mapOrderItem)
    : [];

  return {
    id: apiOrder.orderNumber,
    dbId: apiOrder.id,
    orderNumber: apiOrder.orderNumber,
    userId: apiOrder.userId ?? null,
    status: ORDER_STATUS_LABELS[apiOrder.status] || apiOrder.status,
    apiStatus: apiOrder.status,
    paymentMethod:
      PAYMENT_METHOD_LABELS[apiOrder.paymentMethod] || apiOrder.paymentMethod,
    apiPaymentMethod: apiOrder.paymentMethod,
    promoCode: apiOrder.promoCode || null,
    subtotal: Number(apiOrder.subtotal ?? 0),
    shipping: Number(apiOrder.shipping ?? 0),
    discount: Number(apiOrder.discount ?? 0),
    total: Number(apiOrder.total ?? 0),
    shippingDetails,
    customer: {
      fullName: shippingDetails.fullName || "",
      email: shippingDetails.email || "",
      mobile: shippingDetails.phone || "",
      phone: shippingDetails.phone || "",
      address: shippingDetails.address || "",
      city: shippingDetails.city || "",
      state: shippingDetails.state || "",
      pinCode: shippingDetails.pinCode || "",
      country: shippingDetails.country || "",
    },
    items,
    createdAt: apiOrder.createdAt || null,
    updatedAt: apiOrder.updatedAt || null,
  };
}

function toApiOrderStatus(status) {
  const normalized = String(status || "").trim();
  return ORDER_STATUS_TO_API[normalized] || normalized.toUpperCase();
}

export async function checkoutOrder(shipping, paymentMethod, promoCode = null) {
  const apiPaymentMethod =
    PAYMENT_METHOD_TO_API[String(paymentMethod || "").trim()] || paymentMethod;
  const payload = {
    fullName: shipping?.fullName ?? "",
    email: shipping?.email ?? "",
    phone: shipping?.phone ?? shipping?.mobile ?? "",
    address: shipping?.address ?? "",
    city: shipping?.city ?? "",
    state: shipping?.state ?? "",
    pinCode: shipping?.pinCode ?? "",
    country: shipping?.country ?? "",
    paymentMethod: apiPaymentMethod,
    promoCode:
      typeof promoCode === "string" && promoCode.trim()
        ? promoCode.trim()
        : null,
  };

  return mapOrderResponse(
    await request(`${ORDERS_BASE_URL}/checkout`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  );
}

export async function getMyOrders() {
  const orders = await request(`${ORDERS_BASE_URL}/my`);
  if (!Array.isArray(orders)) {
    throw new Error("The orders API returned an unexpected response.");
  }
  return orders.map(mapOrderResponse);
}

export async function getOrder(orderNumber) {
  const normalized = String(orderNumber || "").trim();
  if (!normalized) {
    throw new Error("An order number is required.");
  }
  return mapOrderResponse(
    await request(`${ORDERS_BASE_URL}/${encodeURIComponent(normalized)}`),
  );
}

export async function getAdminOrders(filters = {}) {
  const params = new URLSearchParams();
  const rawStatus = String(filters?.status || "").trim();
  if (rawStatus && rawStatus !== "All statuses" && rawStatus !== "ALL") {
    params.set("status", toApiOrderStatus(rawStatus));
  }

  const query = params.toString();
  const orders = await request(
    `${ADMIN_ORDERS_BASE_URL}${query ? `?${query}` : ""}`,
  );
  if (!Array.isArray(orders)) {
    throw new Error("The admin orders API returned an unexpected response.");
  }

  const mapped = orders.map(mapOrderResponse);
  const search = String(filters?.search || filters?.query || "")
    .trim()
    .toLowerCase();
  if (!search) return mapped;

  return mapped.filter((order) =>
    `${order.orderNumber} ${order.customer.fullName} ${order.customer.email} ${order.paymentMethod}`
      .toLowerCase()
      .includes(search),
  );
}

export async function updateOrderStatus(orderNumber, status) {
  const normalized = String(orderNumber || "").trim();
  if (!normalized) {
    throw new Error("An order number is required.");
  }
  return mapOrderResponse(
    await request(
      `${ADMIN_ORDERS_BASE_URL}/${encodeURIComponent(normalized)}/status`,
      {
        method: "PUT",
        body: JSON.stringify({ status: toApiOrderStatus(status) }),
      },
    ),
  );
}
