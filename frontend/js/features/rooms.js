import { get, post, put, del } from "../http.js";
import { $, renderTable, openModal, showToast } from "../ui.js";
import { loadHostels } from "./hostels.js";

let rooms = [];
let hostels = [];

async function ensureHostels() {
  // fetch and cache hostels locally for dropdown
  hostels = await get("/hostels/");
  const sel = $("#rooms-hostel-filter");
  sel.innerHTML = `<option value="">All hostels</option>` + hostels.map(h => `<option value="${h.hostel_id}">${h.name}</option>`).join("");
}

async function loadRooms() {
  const hostelId = $("#rooms-hostel-filter").value;
  if (hostelId) {
    rooms = await get(`/rooms/hostel/${hostelId}`);
  } else {
    rooms = await get("/rooms/");
  }
  render();
}

function render() {
  const q = $("#rooms-search").value.trim().toLowerCase();
  const rows = rooms.filter(r => {
    const no = (r.room_no || "").toLowerCase();
    return !q || no.includes(q);
  });
  renderTable("rooms-table", [
    { key: "room_id", label: "ID" },
    { key: "hostel_id", label: "Hostel", format: (v) => (hostels.find(h => h.hostel_id === v)?.name || v) },
    { key: "room_no", label: "Room No" },
    { key: "capacity", label: "Capacity" },
    { key: "current_occupancy", label: "Occupied" }
  ], rows, (r) => `
    <span class="link" data-act="edit" data-id="${r.room_id}">Edit</span>
    <span class="link danger" data-act="delete" data-id="${r.room_id}">Delete</span>
  `);

  document.querySelectorAll('#rooms-table [data-act="edit"]').forEach(el => {
    el.addEventListener("click", () => openEdit(el.dataset.id));
  });
  document.querySelectorAll('#rooms-table [data-act="delete"]').forEach(el => {
    el.addEventListener("click", () => confirmDelete(el.dataset.id));
  });
}

function formHtml(r = {}) {
  const hostelOptions = hostels.map(h => `<option value="${h.hostel_id}" ${String(r.hostel_id) === String(h.hostel_id) ? "selected" : ""}>${h.name}</option>`).join("");
  return `
    <div class="form-grid">
      <div class="field"><label>Hostel*</label><select id="r_hostel_id">${hostelOptions}</select></div>
      <div class="field"><label>Room No*</label><input id="r_room_no" type="text" value="${r.room_no ?? ""}"></div>
      <div class="field"><label>Capacity*</label><input id="r_capacity" type="number" min="1" value="${r.capacity ?? ""}"></div>
    </div>
  `;
}

function readForm() {
  const capacity = Number($("#r_capacity").value);
  if (!Number.isFinite(capacity) || capacity <= 0) {
    showToast("Capacity must be a positive number");
    return null;
  }
  return {
    hostel_id: Number($("#r_hostel_id").value),
    room_no: $("#r_room_no").value.trim(),
    capacity
  };
}

function openCreate() {
  openModal("Add Room", formHtml(), async () => {
    const payload = readForm();
    if (!payload) return;
    if (!payload.hostel_id || !payload.room_no) { showToast("Hostel and Room No are required"); return; }
    await post("/rooms/", payload);
    showToast("Room created");
    await loadRooms();
  });
}

function findById(id) { return rooms.find(r => String(r.room_id) === String(id)); }

function openEdit(id) {
  const r = findById(id);
  openModal(`Edit Room #${id}`, formHtml(r), async () => {
    const payload = readForm();
    if (!payload) return;
    await put(`/rooms/${id}`, {
      room_no: payload.room_no,
      capacity: payload.capacity
    });
    showToast("Room updated");
    await loadRooms();
  });
}

async function confirmDelete(id) {
  if (!confirm(`Delete room #${id}?`)) return;
  await del(`/rooms/${id}`);
  showToast("Room deleted");
  await loadRooms();
}

function bind() {
  $("#btn-room-create").addEventListener("click", openCreate);
  $("#rooms-search").addEventListener("input", render);
  $("#rooms-hostel-filter").addEventListener("change", loadRooms);
}

async function initRooms() {
  bind();
  await ensureHostels();
  await loadRooms();
}

export { initRooms };


