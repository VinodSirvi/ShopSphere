import { imageUrl, products as seedProducts } from "../data/products";

const API_BASE_URL = `${import.meta.env.VITE_API_BASE_URL || "http://localhost:8080"}/api/products`;

function getSeedProduct(apiProduct) {
  return seedProducts.find(
    (product) => product.name.toLowerCase() === String(apiProduct.name || "").toLowerCase(),
  );
}

function normalizeImage(imageUrlValue, fallback) {
  const value = imageUrlValue || fallback || "";
  if (value.startsWith("https://images.unsplash.com/")) {
    return value.replace("https://images.unsplash.com/", "").split("?")[0];
  }
  return value;
}

export function mapApiProduct(apiProduct) {
  const seed = getSeedProduct(apiProduct);
  const price = Number(apiProduct.price);
  const discount = Number(apiProduct.discount || 0);
  const oldPrice = discount > 0 && discount < 100
    ? Number((price / (1 - discount / 100)).toFixed(2))
    : apiProduct.discount == null
      ? seed?.oldPrice || null
      : null;
  return {
    ...seed,
    id: seed?.id || `api-${apiProduct.id}`,
    apiId: apiProduct.id,
    name: apiProduct.name,
    description: apiProduct.description,
    price,
    oldPrice,
    category: apiProduct.category,
    stock: Number(apiProduct.stock ?? 0),
    rating: Number(apiProduct.rating ?? seed?.rating ?? 0),
    reviews: seed?.reviews ?? 0,
    badge: seed?.badge || (discount > 0 ? `${discount}% off` : "New arrival"),
    image: normalizeImage(apiProduct.imageUrl, seed?.image),
    imageAlt: seed?.imageAlt || apiProduct.name,
    color: seed?.color || "sand",
    imagePosition: seed?.imagePosition || "50% 50%",
    discount,
  };
}

function toApiProduct(product) {
  const discount = product.oldPrice && product.oldPrice > product.price
    ? Number((((product.oldPrice - product.price) / product.oldPrice) * 100).toFixed(2))
    : Number(product.discount || 0);
  return {
    name: product.name,
    description: product.description,
    price: Number(product.price),
    imageUrl: /^https?:\/\//i.test(product.image)
      ? product.image
      : imageUrl(product.image),
    category: product.category,
    stock: Number(product.stock),
    discount,
    rating: Number(product.rating),
  };
}

async function request(path = "", options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Could not reach the ShopSphere product API. Check that the backend is running on port 8080 and CORS is enabled.");
  }

  if (!response.ok) {
    let detail = "";
    try {
      const body = await response.json();
      detail = body.message || body.error || "";
    } catch {
      detail = await response.text().catch(() => "");
    }
    throw new Error(detail || `Product API request failed (${response.status}).`);
  }

  if (response.status === 204) return null;
  return response.json();
}

export async function fetchProducts() {
  const productsFromApi = await request();
  if (!Array.isArray(productsFromApi)) {
    throw new Error("The product API returned an unexpected response.");
  }
  return productsFromApi.map(mapApiProduct);
}

export async function createProduct(product) {
  return mapApiProduct(await request("", {
    method: "POST",
    body: JSON.stringify(toApiProduct(product)),
  }));
}

export async function updateProduct(product) {
  if (product.apiId == null) {
    throw new Error("This product has no backend ID and cannot be updated.");
  }
  return mapApiProduct(await request(`/${product.apiId}`, {
    method: "PUT",
    body: JSON.stringify(toApiProduct(product)),
  }));
}

export async function deleteProduct(product) {
  if (product.apiId == null) {
    throw new Error("This product has no backend ID and cannot be deleted.");
  }
  await request(`/${product.apiId}`, { method: "DELETE" });
}

export async function seedDefaultProducts() {
  const created = [];
  for (const product of seedProducts) {
    created.push(await createProduct(product));
  }
  return created;
}
