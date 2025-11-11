import { get, post, put, del } from "../http.js";
import { $, renderTable, openModal, showToast } from "../ui.js";
import { isWarden } from "../auth.js";

let staff = [];
let hostels = [];

async function ensureHostels() {
  hostels = await get("/hostels/");
  const sel = $("#staff-hostel-filter");
  sel.innerHTML = `<option value="">All hostels</option>` + hostels.map(h => `<option value="${h.hostel_id}">${h.name}</option>`).join("");
}

async function loadStaff() {
  const hostelId = $("#staff-hostel-filter").value;
  if (hostelId) staff = await get(`/staff/hostel/${hostelId}`);
  else staff = await get("/staff/");
  render();
}

function render() {
  const q = $("#staff-search").value.trim().toLowerCase();
  const rows = staff.filter(s => !q || (s.name || "").toLowerCase().includes(q));
  const canEdit = isWarden();
  renderTable("staff-table", [
    { key: "staff_id", label: "ID" },
    { key: "name", label: "Name" },
    { key: "contact_no", label: "Contact" },
    { key: "salary", label: "Salary" },
    { key: "languages_known", label: "Languages" },
    { key: "hostel_id", label: "Hostel", format: (v) => (hostels.find(h => h.hostel_id === v)?.name || v) }
  ], rows, canEdit ? (r) => `
    <span class="link" data-act="edit" data-id="${r.staff_id}">Edit</span>
    <span class="link danger" data-act="delete" data-id="${r.staff_id}">Delete</span>
  ` : null);
  if (canEdit) {
    document.querySelectorAll('#staff-table [data-act="edit"]').forEach(el => el.addEventListener("click", () => openEdit(el.dataset.id)));
    document.querySelectorAll('#staff-table [data-act="delete"]').forEach(el => el.addEventListener("click", () => confirmDelete(el.dataset.id)));
  }
}

function formHtml(s = {}) {
  const hostelOptions = hostels.map(h => `<option value="${h.hostel_id}" ${String(s.hostel_id) === String(h.hostel_id) ? "selected" : ""}>${h.name}</option>`).join("");
  return `
    <div class="form-grid">
      <div class="field"><label>Hostel*</label><select id="s_hostel_id">${hostelOptions}</select></div>
      <div class="field"><label>Name*</label><input id="s_name" type="text" value="${s.name ?? ""}"></div>
      <div class="field"><label>Contact</label><input id="s_contact" type="text" value="${s.contact_no ?? ""}"></div>
      <div class="field"><label>Salary</label><input id="s_salary" type="number" value="${s.salary ?? ""}"></div>
      <div class="field"><label>Languages</label><input id="s_lang" type="text" value="${s.languages_known ?? ""}"></div>
    </div>
  `;
}

function readForm() {
  return {
    hostel_id: Number($("#s_hostel_id").value),
    name: $("#s_name").value.trim(),
    contact_no: $("#s_contact").value.trim() || null,
    salary: toNum($("#s_salary").value),
    languages_known: $("#s_lang").value.trim() || null
  };
}

function toNum(v) { const n = Number(v); return Number.isFinite(n) ? n : null; }

function openCreate() {
  openModal("Add Staff", formHtml(), async () => {
    const payload = readForm();
    if (!payload.hostel_id || !payload.name) { showToast("Hostel and Name are required"); return; }
    await post("/staff/", payload);
    showToast("Staff created");
    await loadStaff();
  });
}

function findById(id) { return staff.find(s => String(s.staff_id) === String(id)); }

function openEdit(id) {
  const s = findById(id);
  openModal(`Edit Staff #${id}`, formHtml(s), async () => {
    const payload = readForm();
    await put(`/staff/${id}`, payload);
    showToast("Staff updated");
    await loadStaff();
  });
}

async function confirmDelete(id) {
  if (!confirm(`Delete staff #${id}?`)) return;
  await del(`/staff/${id}`);
  showToast("Staff deleted");
  await loadStaff();
}

function bind() {
  const createBtn = $("#btn-staff-create");
  if (isWarden()) {
    createBtn.addEventListener("click", openCreate);
  } else {
    createBtn.classList.add("hidden");
  }
  $("#staff-search").addEventListener("input", render);
  $("#staff-hostel-filter").addEventListener("change", loadStaff);
}

async function initStaff() {
  bind();
  await ensureHostels();
  await loadStaff();
}

export { initStaff };





