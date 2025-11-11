const STORAGE_KEY = "hm_session";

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
  if (role === "student") {
    if (password !== STUDENT_PASSWORD) throw new Error("Invalid credentials");
  } else if (role === "warden") {
    if (password !== WARDEN_PASSWORD) throw new Error("Invalid credentials");
  } else {
    throw new Error("Unknown role");
  }
  const session = { role, id: cleanId };
  persistSession(session);
  return session;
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

