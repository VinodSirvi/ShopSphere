import { API_ORIGIN, authFetch } from "./authApi";
import { mapApiProduct } from "./productApi";

const CART_BASE_URL = `${API_ORIGIN}/api/cart`;

async function request(path = "", options = {}) {
  let response;
  try {
    response = await authFetch(`${CART_BASE_URL}${path}`, options);
  } catch {
    throw new Error(
      "Could not reach the ShopSphere cart API. Check that the backend is running on port 8080 and CORS is enabled.",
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
    const error = new Error(detail || `Cart API request failed (${response.status}).`);
    error.status = response.status;
    if (fieldErrors) error.fieldErrors = fieldErrors;
    throw error;
  }

  if (response.status === 204) return null;
  return response.json();
}

export function mapCartItem(item) {
  const product = mapApiProduct({
    id: item.productId,
    name: item.name,
    description: item.description,
    price: item.price,
    imageUrl: item.imageUrl,
    category: item.category,
    stock: item.stock,
    discount: item.discount,
    rating: item.rating,
  });

  return {
    id: item.id,
    productId: item.productId,
    name: item.name,
    description: item.description,
    category: item.category,
    imageUrl: item.imageUrl || null,
    price: Number(item.price ?? 0),
    discount: Number(item.discount ?? 0),
    rating: Number(item.rating ?? 0),
    stock: Number(item.stock ?? 0),
    quantity: Number(item.quantity ?? 0),
    lineTotal: Number(item.lineTotal ?? 0),
    product,
  };
}

export function mapCartResponse(cartResponse) {
  if (!cartResponse || !Array.isArray(cartResponse.items)) {
    throw new Error("The cart API returned an unexpected response.");
  }
  return {
    items: cartResponse.items.map(mapCartItem),
    itemCount: Number(cartResponse.itemCount ?? 0),
    subtotal: Number(cartResponse.subtotal ?? 0),
    shipping: Number(cartResponse.shipping ?? 0),
    total: Number(cartResponse.total ?? 0),
    notices: Array.isArray(cartResponse.notices) ? cartResponse.notices : [],
  };
}

function requireProductId(productId) {
  if (productId == null || !Number.isInteger(Number(productId)) || Number(productId) <= 0) {
    throw new Error("A valid backend product ID is required.");
  }
  return Number(productId);
}

export async function getCart() {
  return mapCartResponse(await request());
}

export async function addCartItem(productId, quantity = 1) {
  const id = requireProductId(productId);
  return mapCartResponse(
    await request("/items", {
      method: "POST",
      body: JSON.stringify({ productId: id, quantity: Number(quantity) }),
    }),
  );
}

export async function updateCartItem(productId, quantity) {
  const id = requireProductId(productId);
  return mapCartResponse(
    await request(`/items/${id}`, {
      method: "PUT",
      body: JSON.stringify({ quantity: Number(quantity) }),
    }),
  );
}

export async function removeCartItem(productId) {
  const id = requireProductId(productId);
  return mapCartResponse(
    await request(`/items/${id}`, {
      method: "DELETE",
    }),
  );
}

export async function mergeGuestCart(items) {
  const normalizedItems = Array.isArray(items)
    ? items
        .map((item) => ({
          productId: Number(item?.productId ?? item?.product?.apiId),
          quantity: Number(item?.quantity),
        }))
        .filter(
          (item) =>
            Number.isInteger(item.productId) &&
            item.productId > 0 &&
            Number.isInteger(item.quantity) &&
            item.quantity >= 1,
        )
    : [];

  return mapCartResponse(
    await request("/merge", {
      method: "POST",
      body: JSON.stringify({ items: normalizedItems }),
    }),
  );
}

export async function clearCart() {
  await request("", { method: "DELETE" });
}
