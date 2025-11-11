import { get, post, put, del } from "../http.js";
import { $, renderTable, openModal, showToast } from "../ui.js";
import { isWarden } from "../auth.js";

let wardens = [];
let hostels = [];

async function ensureHostels() {
  hostels = await get("/hostels/");
  const sel = $("#wardens-hostel-filter");
  sel.innerHTML = `<option value="">All hostels</option>` + hostels.map(h => `<option value="${h.hostel_id}">${h.name}</option>`).join("");
}

async function loadWardens() {
  const hostelId = $("#wardens-hostel-filter").value;
  if (hostelId) wardens = await get(`/warden/hostel/${hostelId}`);
  else wardens = await get("/warden/");
  render();
}

function render() {
  const q = $("#wardens-search").value.trim().toLowerCase();
  const rows = wardens.filter(w => {
    const n = (w.name || "").toLowerCase();
    const e = (w.email || "").toLowerCase();
    return !q || n.includes(q) || e.includes(q);
  });
  const canEdit = isWarden();
  renderTable("wardens-table", [
    { key: "warden_id", label: "ID" },
    { key: "name", label: "Name" },
    { key: "contact_no", label: "Contact" },
    { key: "email", label: "Email" },
    { key: "hostel_id", label: "Hostel", format: (v) => (hostels.find(h => h.hostel_id === v)?.name || v) }
  ], rows, canEdit ? (r) => `
    <span class="link" data-act="edit" data-id="${r.warden_id}">Edit</span>
    <span class="link danger" data-act="delete" data-id="${r.warden_id}">Delete</span>
  ` : null);
  if (canEdit) {
    document.querySelectorAll('#wardens-table [data-act="edit"]').forEach(el => el.addEventListener("click", () => openEdit(el.dataset.id)));
    document.querySelectorAll('#wardens-table [data-act="delete"]').forEach(el => el.addEventListener("click", () => confirmDelete(el.dataset.id)));
  }
}

function formHtml(w = {}) {
  const hostelOptions = hostels.map(h => `<option value="${h.hostel_id}" ${String(w.hostel_id) === String(h.hostel_id) ? "selected" : ""}>${h.name}</option>`).join("");
  return `
    <div class="form-grid">
      <div class="field"><label>Hostel*</label><select id="w_hostel_id">${hostelOptions}</select></div>
      <div class="field"><label>Name*</label><input id="w_name" type="text" value="${w.name ?? ""}"></div>
      <div class="field"><label>Contact</label><input id="w_contact" type="text" value="${w.contact_no ?? ""}"></div>
      <div class="field"><label>Email</label><input id="w_email" type="email" value="${w.email ?? ""}"></div>
    </div>
  `;
}

function readForm() {
  return {
    hostel_id: Number($("#w_hostel_id").value),
    name: $("#w_name").value.trim(),
    contact_no: $("#w_contact").value.trim() || null,
    email: $("#w_email").value.trim() || null
  };
}

function openCreate() {
  openModal("Add Warden", formHtml(), async () => {
    const payload = readForm();
    if (!payload.hostel_id || !payload.name) { showToast("Hostel and Name are required"); return; }
    await post("/warden/", payload);
    showToast("Warden created");
    await loadWardens();
  });
}

function findById(id) { return wardens.find(w => String(w.warden_id) === String(id)); }

function openEdit(id) {
  const w = findById(id);
  openModal(`Edit Warden #${id}`, formHtml(w), async () => {
    const payload = readForm();
    await put(`/warden/${id}`, payload);
    showToast("Warden updated");
    await loadWardens();
  });
}

async function confirmDelete(id) {
  if (!confirm(`Delete warden #${id}?`)) return;
  await del(`/warden/${id}`);
  showToast("Warden deleted");
  await loadWardens();
}

function bind() {
  const createBtn = $("#btn-warden-create");
  if (isWarden()) {
    createBtn.addEventListener("click", openCreate);
  } else {
    createBtn.classList.add("hidden");
  }
  $("#wardens-search").addEventListener("input", render);
  $("#wardens-hostel-filter").addEventListener("change", loadWardens);
}

async function initWardens() {
  bind();
  await ensureHostels();
  await loadWardens();
}

export { initWardens };





