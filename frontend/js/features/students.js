import { get, post, put, del } from "../http.js";
import { $, openModal, showToast, renderTable } from "../ui.js";
import { isWarden } from "../auth.js";

let students = [];
let hostels = [];
let roomsByHostel = new Map();

function nameOf(s) {
  return [s.first_name, s.middle_name, s.last_name].filter(Boolean).join(" ");
}

async function loadStudents() {
  const sort = $("#students-sort") ? $("#students-sort").value : "";
  const qs = sort ? `?sort=${encodeURIComponent(sort)}` : "";
  const data = await get(`/students/${qs}`);
  students = Array.isArray(data) ? data : [];
  render();
}

function render() {
  const q = $("#students-search").value.trim().toLowerCase();
  const filtered = students.filter(s => {
    const name = nameOf(s).toLowerCase();
    const email = (s.email || "").toLowerCase();
    return !q || name.includes(q) || email.includes(q);
  });
  const canEdit = isWarden();
  renderTable("students-table", [
    { key: "student_id", label: "ID" },
    { key: "name", label: "Name", format: (_, r) => nameOf(r) },
    { key: "age", label: "Age" },
    { key: "gender", label: "Gender" },
    { key: "course_year", label: "Year" },
    { key: "contact_no", label: "Contact" },
    { key: "email", label: "Email" },
    { key: "hostel_id", label: "Hostel" },
    { key: "room_id", label: "Room" }
  ], filtered, canEdit ? (r) => `
    <span class="link" data-act="edit" data-id="${r.student_id}">Edit</span>
    <span class="link danger" data-act="delete" data-id="${r.student_id}">Delete</span>
  ` : null);

  if (canEdit) {
    document.querySelectorAll('#students-table [data-act="edit"]').forEach(el => {
      el.addEventListener("click", () => openEdit(el.dataset.id));
    });
    document.querySelectorAll('#students-table [data-act="delete"]').forEach(el => {
      el.addEventListener("click", () => confirmDelete(el.dataset.id));
    });
  }
}

function openCreate() {
  openModal("Add Student", formHtml(), async () => {
    const payload = readForm();
    if (!payload.first_name || !payload.last_name) {
      showToast("first_name and last_name are required");
      return;
    }
    await post("/students/", payload);
    showToast("Student created");
    await loadStudents();
  });
}

function findById(id) {
  return students.find(s => String(s.student_id) === String(id));
}

function openEdit(id) {
  const s = findById(id);
  openModal(`Edit Student #${id}`, formHtml(s), async () => {
    const payload = readForm();
    await put(`/students/${id}`, payload);
    showToast("Student updated");
    await loadStudents();
  });
}

async function confirmDelete(id) {
  if (!confirm(`Delete student #${id}?`)) return;
  await del(`/students/${id}`);
  showToast("Student deleted");
  await loadStudents();
}

function hostelOptions(selectedId) {
  return `<option value="">Unassigned</option>` + hostels.map(h =>
    `<option value="${h.hostel_id}" ${String(selectedId ?? "") === String(h.hostel_id) ? "selected" : ""}>${h.name}</option>`
  ).join("");
}

function roomOptions(hostelId, selectedRoomId) {
  if (!hostelId) return `<option value="">Unassigned</option>`;
  const list = roomsByHostel.get(String(hostelId)) || [];
  const opts = [`<option value="">Unassigned</option>`].concat(list.map(r =>
    `<option value="${r.room_id}" ${String(selectedRoomId ?? "") === String(r.room_id) ? "selected" : ""}>${r.room_no} (cap ${r.capacity}, occ ${r.current_occupancy})</option>`
  ));
  return opts.join("");
}

function formHtml(s = {}) {
  const hostelId = s.hostel_id ?? "";
  const roomId = s.room_id ?? "";
  return `
    <div class="form-grid">
      <div class="field"><label>First Name*</label><input id="f_first" type="text" value="${s.first_name ?? ""}"></div>
      <div class="field"><label>Middle Name</label><input id="f_middle" type="text" value="${s.middle_name ?? ""}"></div>
      <div class="field"><label>Last Name*</label><input id="f_last" type="text" value="${s.last_name ?? ""}"></div>
      <div class="field"><label>Age</label><input id="f_age" type="number" value="${s.age ?? ""}"></div>
      <div class="field"><label>Gender</label><input id="f_gender" type="text" value="${s.gender ?? ""}" placeholder="M/F/Other"></div>
      <div class="field"><label>Course Year</label><input id="f_year" type="number" value="${s.course_year ?? ""}"></div>
      <div class="field"><label>Contact</label><input id="f_contact" type="text" value="${s.contact_no ?? ""}"></div>
      <div class="field"><label>Email</label><input id="f_email" type="email" value="${s.email ?? ""}"></div>
      <div class="field"><label>Hostel</label>
        <select id="f_hostel">${hostelOptions(hostelId)}</select>
      </div>
      <div class="field"><label>Room</label>
        <select id="f_room">${roomOptions(hostelId, roomId)}</select>
      </div>
    </div>
    <script>
      (function(){
        const hostelSel = document.getElementById('f_hostel');
        const roomSel = document.getElementById('f_room');
        hostelSel?.addEventListener('change', () => {
          const hid = hostelSel.value;
          const data = window.__roomsByHostel || {};
          const list = data[String(hid)] || [];
          roomSel.innerHTML = '<option value=\"\">Unassigned</option>' + list.map(r => '<option value=\"'+r.room_id+'\">'+r.room_no+' (cap '+r.capacity+', occ '+r.current_occupancy+')</option>').join('');
        });
      })();
    </script>
  `;
}

function readForm() {
  return {
    first_name: document.getElementById("f_first").value.trim(),
    middle_name: document.getElementById("f_middle").value.trim() || null,
    last_name: document.getElementById("f_last").value.trim(),
    age: toNum(document.getElementById("f_age").value),
    gender: document.getElementById("f_gender").value.trim() || null,
    course_year: toNum(document.getElementById("f_year").value),
    contact_no: document.getElementById("f_contact").value.trim() || null,
    email: document.getElementById("f_email").value.trim() || null,
    hostel_id: toNum(document.getElementById("f_hostel")?.value),
    room_id: toNum(document.getElementById("f_room")?.value)
  };
}

function toNum(v) { const n = Number(v); return Number.isFinite(n) ? n : null; }

function bind() {
  const createBtn = $("#btn-student-create");
  if (isWarden()) {
    createBtn.addEventListener("click", openCreate);
  } else {
    createBtn.classList.add("hidden");
  }
  $("#students-search").addEventListener("input", render);
  const sortEl = $("#students-sort");
  if (sortEl) sortEl.addEventListener("change", loadStudents);
}

async function initStudents() {
  bind();
  // load hostels and rooms for selectors
  hostels = await get("/hostels/");
  roomsByHostel = new Map();
  for (const h of hostels) {
    const list = await get(`/rooms/hostel/${h.hostel_id}`);
    roomsByHostel.set(String(h.hostel_id), list);
  }
  // expose for inline script to consume
  window.__roomsByHostel = Object.fromEntries(Array.from(roomsByHostel.entries()));
  await loadStudents();
}

export { initStudents };





