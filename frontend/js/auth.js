const STORAGE_KEY = "hm_session";
const PASSWORD_STORE = "hm_passwords";

const STUDENT_PASSWORD = "student123";
const WARDEN_PASSWORD = "warden123";

function persistSession(session) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

function readSession() {
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (_) {
    sessionStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

async function login(role, id, password) {
  const cleanId = String(id).trim();
  if (!cleanId) {
    throw new Error("ID is required");
  }
  const stored = getStoredPassword(role, cleanId);
  const expected = stored ?? (role === "student" ? STUDENT_PASSWORD : (role === "warden" ? WARDEN_PASSWORD : null));
  if (!expected) throw new Error("Unknown role");
  if (password !== expected) throw new Error("Invalid credentials");
  const session = { role, id: cleanId };
  persistSession(session);
  return session;
}

function readPasswordStore() {
  try {
    const raw = localStorage.getItem(PASSWORD_STORE);
    return raw ? JSON.parse(raw) : {};
  } catch (_) { return {}; }
}

function writePasswordStore(obj) {
  localStorage.setItem(PASSWORD_STORE, JSON.stringify(obj));
}

function getStoredPassword(role, id) {
  const store = readPasswordStore();
  return store[`${role}:${id}`] ?? null;
}

function setStoredPassword(role, id, password) {
  const store = readPasswordStore();
  store[`${role}:${id}`] = password;
  writePasswordStore(store);
}

async function changePassword(role, id, oldPassword, newPassword) {
  const cleanId = String(id).trim();
  if (!cleanId) throw new Error("ID required");
  const current = getStoredPassword(role, cleanId) ?? (role === "student" ? STUDENT_PASSWORD : (role === "warden" ? WARDEN_PASSWORD : null));
  if (oldPassword !== current) throw new Error("Current password incorrect");
  setStoredPassword(role, cleanId, newPassword);
  return true;
}

function logout() {
  sessionStorage.removeItem(STORAGE_KEY);
}

function getCurrentUser() {
  return readSession();
}

function isWarden() {
  return getCurrentUser()?.role === "warden";
}

function isStudent() {
  return getCurrentUser()?.role === "student";
}

function requireLogin(role) {
  const session = getCurrentUser();
  if (!session) return false;
  return role ? session.role === role : true;
}

export {
  login,
  logout,
  getCurrentUser,
  isWarden,
  isStudent,
  requireLogin
};

export { changePassword };

