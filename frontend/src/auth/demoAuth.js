const USERS_KEY = "shopsphere-demo-users";
const PERSISTENT_SESSION_KEY = "shopsphere-demo-session";
const SESSION_KEY = "shopsphere-demo-tab-session";

function readUsers() {
  try {
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
    return Array.isArray(users) ? users : [];
  } catch {
    return [];
  }
}

function toPublicUser(user) {
  return { id: user.id, name: user.name, email: user.email, phone: user.phone };
}

async function hashPassword(password, salt) {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Secure browser cryptography is unavailable.");
  }
  const bytes = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export async function registerDemoUser({ name, email, phone, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const users = readUsers();
  if (users.some((user) => user.email === normalizedEmail)) {
    return { error: "An account with this email already exists." };
  }

  try {
    const account = {
      id: globalThis.crypto.randomUUID(),
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      createdAt: new Date().toISOString(),
    };
    account.passwordHash = await hashPassword(password, account.id);
    localStorage.setItem(USERS_KEY, JSON.stringify([...users, account]));
    return { user: toPublicUser(account) };
  } catch {
    return { error: "This browser could not save the demo account. Please try again." };
  }
}

export async function authenticateDemoUser(email, password) {
  const normalizedEmail = email.trim().toLowerCase();
  const account = readUsers().find((user) => user.email === normalizedEmail);
  if (!account) return { error: "Email or password is incorrect." };

  try {
    const passwordHash = await hashPassword(password, account.id);
    if (passwordHash !== account.passwordHash) {
      return { error: "Email or password is incorrect." };
    }
    return { user: toPublicUser(account) };
  } catch {
    return { error: "This browser could not verify the demo account. Please try again." };
  }
}

export function loadDemoSession() {
  try {
    const session =
      localStorage.getItem(PERSISTENT_SESSION_KEY) ||
      sessionStorage.getItem(SESSION_KEY);
    if (!session) return null;
    const user = JSON.parse(session);
    return user?.id && user?.name && user?.email ? user : null;
  } catch {
    return null;
  }
}

export function saveDemoSession(user, remember) {
  const session = JSON.stringify(toPublicUser(user));
  localStorage.removeItem(PERSISTENT_SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  if (remember) localStorage.setItem(PERSISTENT_SESSION_KEY, session);
  else sessionStorage.setItem(SESSION_KEY, session);
}

export function clearDemoSession() {
  localStorage.removeItem(PERSISTENT_SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
}

export function loadDemoCustomers() {
  try {
    const users = readUsers();
    return users.map(({ id, name, email, phone, createdAt }) => ({
      id,
      name,
      email,
      phone,
      createdAt: createdAt || null,
    }));
  } catch {
    return [];
  }
}
