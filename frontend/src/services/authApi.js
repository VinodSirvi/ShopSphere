export const API_ORIGIN = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

let cachedCsrf = null;
let pendingCsrfPromise = null;

export function clearCsrfCache() {
  cachedCsrf = null;
  pendingCsrfPromise = null;
}

async function fetchCsrfToken() {
  if (cachedCsrf?.token) return cachedCsrf;
  if (!pendingCsrfPromise) {
    pendingCsrfPromise = fetch(`${API_ORIGIN}/api/auth/csrf`, {
      credentials: "include",
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Could not initialize a secure session.");
        }
        const data = await response.json();
        cachedCsrf = {
          headerName: data.headerName || "X-XSRF-TOKEN",
          token: data.token,
        };
        return cachedCsrf;
      })
      .finally(() => {
        pendingCsrfPromise = null;
      });
  }
  return pendingCsrfPromise;
}

export async function authFetch(url, options = {}) {
  const method = String(options.method || "GET").toUpperCase();
  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...options.headers,
  };

  if (MUTATING_METHODS.has(method)) {
    const csrf = await fetchCsrfToken();
    headers[csrf.headerName] = csrf.token;
  }

  return fetch(url, {
    ...options,
    method,
    credentials: "include",
    headers,
  });
}

async function parseErrorBody(response) {
  try {
    const body = await response.json();
    return {
      message: body.message || body.error || "",
      fieldErrors:
        body.fieldErrors && typeof body.fieldErrors === "object"
          ? body.fieldErrors
          : null,
    };
  } catch {
    const text = await response.text().catch(() => "");
    return { message: text, fieldErrors: null };
  }
}

export async function registerUser({ name, email, phone, password, remember = true }) {
  let response;
  try {
    response = await authFetch(`${API_ORIGIN}/api/auth/register`, {
      method: "POST",
      body: JSON.stringify({ name, email, phone, password, remember }),
    });
  } catch {
    return {
      error: "Could not reach the ShopSphere server. Check that the backend is running.",
    };
  }

  if (!response.ok) {
    const { message, fieldErrors } = await parseErrorBody(response);
    return {
      error: message || `Registration failed (${response.status}).`,
      fieldErrors,
    };
  }

  const data = await response.json();
  clearCsrfCache();
  return { user: data.user };
}

export async function loginUser({ email, password, remember = false }) {
  let response;
  try {
    response = await authFetch(`${API_ORIGIN}/api/auth/login`, {
      method: "POST",
      body: JSON.stringify({ email, password, remember }),
    });
  } catch {
    return {
      error: "Could not reach the ShopSphere server. Check that the backend is running.",
    };
  }

  if (!response.ok) {
    const { message, fieldErrors } = await parseErrorBody(response);
    return {
      error: message || `Sign in failed (${response.status}).`,
      fieldErrors,
    };
  }

  const data = await response.json();
  clearCsrfCache();
  return { user: data.user };
}

export async function logoutUser() {
  try {
    const response = await authFetch(`${API_ORIGIN}/api/auth/logout`, {
      method: "POST",
    });
    if (!response.ok && response.status !== 204 && response.status !== 401) {
      throw new Error("Could not sign out cleanly.");
    }
  } finally {
    clearCsrfCache();
  }
}

export async function fetchCurrentUser() {
  let response;
  try {
    response = await authFetch(`${API_ORIGIN}/api/auth/me`);
  } catch {
    return { user: null, error: "Could not reach the ShopSphere server." };
  }

  if (response.status === 401) {
    return { user: null, error: "" };
  }
  if (!response.ok) {
    const { message } = await parseErrorBody(response);
    return { user: null, error: message || `Session check failed (${response.status}).` };
  }

  const data = await response.json();
  return { user: data.user || null, error: "" };
}

export async function fetchAdminCustomers() {
  let response;
  try {
    response = await authFetch(`${API_ORIGIN}/api/admin/customers`);
  } catch {
    throw new Error("Could not reach the ShopSphere server to load customers.");
  }

  if (!response.ok) {
    const { message } = await parseErrorBody(response);
    throw new Error(message || `Could not load customers (${response.status}).`);
  }

  const customers = await response.json();
  if (!Array.isArray(customers)) {
    throw new Error("The customers API returned an unexpected response.");
  }
  return customers;
}
