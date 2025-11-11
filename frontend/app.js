import { handleHashChange, setRouteGuard } from "./js/router.js";
import { initStudents } from "./js/features/students.js";
import { initHostels } from "./js/features/hostels.js";
import { initRooms } from "./js/features/rooms.js";
import { initStaff } from "./js/features/staff.js";
import { initWardens } from "./js/features/wardens.js";
import { initVisitors } from "./js/features/visitors.js";
import { initFees } from "./js/features/fees.js";
import { initProfile } from "./js/features/profile.js";
import { get } from "./js/http.js";
import { getCurrentUser, isWarden, isStudent, logout } from "./js/auth.js";

const loginBtn = document.getElementById("btn-login");
const logoutBtn = document.getElementById("btn-logout");
const userLabel = document.getElementById("current-user-label");
const profileLink = document.getElementById("profile-link");

const navLinks = Array.from(document.querySelectorAll(".nav a"));

function setNavVisibility(role) {
  navLinks.forEach((link) => {
    if (link.id === "profile-link") {
      link.classList.toggle("hidden", role !== "student");
      return;
    }
    if (link.getAttribute("href") === "#dashboard") {
      link.classList.toggle("hidden", role === "student");
      return;
    }
    link.classList.toggle("hidden", role === "student");
  });
}

async function initDashboardCards() {
  try {
    const [students, hostels, rooms, fees] = await Promise.all([
      get("/students/"),
      get("/hostels/"),
      get("/rooms/"),
      get("/fees/")
    ]);
    document.getElementById("card-students").textContent = students.length ?? "-";
    document.getElementById("card-hostels").textContent = hostels.length ?? "-";
    document.getElementById("card-rooms").textContent = rooms.length ?? "-";
    document.getElementById("card-fees").textContent = (fees.filter?.(f => f.status === "Pending").length) ?? "-";
  } catch (_) {
    // ignore totals if backend not reachable
  }
}

function updateHeader(session) {
  if (session) {
    userLabel.textContent = session.role === "warden"
      ? `Logged in as Warden #${session.id}`
      : `Logged in as Student #${session.id}`;
    userLabel.classList.remove("hidden");
    loginBtn.classList.add("hidden");
    logoutBtn.classList.remove("hidden");
  } else {
    userLabel.classList.add("hidden");
    loginBtn.classList.remove("hidden");
    logoutBtn.classList.add("hidden");
  }
}

async function initForWarden() {
  await Promise.all([
    initStudents(),
    initHostels(),
    initRooms(),
    initStaff(),
    initWardens(),
    initVisitors(),
    initFees(),
    initDashboardCards()
  ]);
}

async function initForStudent(session) {
  await initProfile(session.id);
}

async function initForGuest() {
  await Promise.all([
    initStudents(),
    initHostels(),
    initRooms(),
    initStaff(),
    initWardens(),
    initVisitors(),
    initFees(),
    initDashboardCards()
  ]);
}

function bindHeaderActions() {
  loginBtn.addEventListener("click", () => {
    window.location.href = "./login.html";
  });
  logoutBtn.addEventListener("click", () => {
    logout();
    window.location.href = "./home.html";
  });
}

async function bootstrap() {
  bindHeaderActions();
  const session = getCurrentUser();
  updateHeader(session);
  setNavVisibility(session?.role);

  if (isWarden()) {
    await initForWarden();
  } else if (isStudent()) {
    await initForStudent(session);
  } else {
    await initForGuest();
  }

  setRouteGuard((target) => {
    if (isStudent() && target !== "profile") {
      return "profile";
    }
    return target;
  });

  if (isStudent()) {
    window.location.hash = "#profile";
  }

  handleHashChange();
}

bootstrap();