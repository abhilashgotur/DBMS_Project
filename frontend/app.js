import { handleHashChange } from "./js/router.js";
import { initStudents } from "./js/features/students.js";
import { initHostels } from "./js/features/hostels.js";
import { initRooms } from "./js/features/rooms.js";
import { initStaff } from "./js/features/staff.js";
import { initWardens } from "./js/features/wardens.js";
import { initVisitors } from "./js/features/visitors.js";
import { initFees } from "./js/features/fees.js";
import { get } from "./js/http.js";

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

async function bootstrap() {
  // Init router
  handleHashChange();
  // Init pages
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

bootstrap();

