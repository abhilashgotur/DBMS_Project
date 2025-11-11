import { get, post, put, del } from "../http.js";
import { $, renderTable, openModal, showToast } from "../ui.js";
import { isWarden } from "../auth.js";

let hostels = [];

async function loadHostels() {
  hostels = await get("/hostels/");
  render();
}

function render() {
  const q = $("#hostels-search").value.trim().toLowerCase();
  const rows = hostels.filter(h => {
    const n = (h.name || "").toLowerCase();
    const l = (h.location || "").toLowerCase();
    return !q || n.includes(q) || l.includes(q);
  });
  const canEdit = isWarden();
  renderTable("hostels-table", [
    { key: "hostel_id", label: "ID" },
    { key: "name", label: "Name" },
    { key: "type", label: "Type" },
    { key: "capacity", label: "Capacity" },
    { key: "location", label: "Location" }
  ], rows, canEdit ? (r) => `
    <span class="link" data-act="edit" data-id="${r.hostel_id}">Edit</span>
    <span class="link danger" data-act="delete" data-id="${r.hostel_id}">Delete</span>
  ` : null);

  if (canEdit) {
    document.querySelectorAll('#hostels-table [data-act="edit"]').forEach(el => {
      el.addEventListener("click", () => openEdit(el.dataset.id));
    });
    document.querySelectorAll('#hostels-table [data-act="delete"]').forEach(el => {
      el.addEventListener("click", () => confirmDelete(el.dataset.id));
    });
  }
}

function formHtml(h = {}) {
  return `
    <div class="form-grid">
      <div class="field"><label>Name*</label><input id="h_name" type="text" value="${h.name ?? ""}"></div>
      <div class="field"><label>Type (Male/Female)</label><input id="h_type" type="text" value="${h.type ?? ""}"></div>
      <div class="field"><label>Capacity</label><input id="h_capacity" type="number" value="${h.capacity ?? ""}"></div>
      <div class="field"><label>Location</label><input id="h_location" type="text" value="${h.location ?? ""}"></div>
    </div>
  `;
}

function readForm() {
  return {
    name: $("#h_name").value.trim(),
    type: $("#h_type").value.trim() || null,
    capacity: toNum($("#h_capacity").value),
    location: $("#h_location").value.trim() || null
  };
}

function toNum(v) { const n = Number(v); return Number.isFinite(n) ? n : null; }

function openCreate() {
  openModal("Add Hostel", formHtml(), async () => {
    const payload = readForm();
    if (!payload.name) { showToast("Name is required"); return; }
    await post("/hostels/", payload);
    showToast("Hostel created");
    await loadHostels();
  });
}

function findById(id) { return hostels.find(h => String(h.hostel_id) === String(id)); }

function openEdit(id) {
  const h = findById(id);
  openModal(`Edit Hostel #${id}`, formHtml(h), async () => {
    const payload = readForm();
    await put(`/hostels/${id}`, payload);
    showToast("Hostel updated");
    await loadHostels();
  });
}

async function confirmDelete(id) {
  if (!confirm(`Delete hostel #${id}?`)) return;
  await del(`/hostels/${id}`);
  showToast("Hostel deleted");
  await loadHostels();
}

function bind() {
  const createBtn = $("#btn-hostel-create");
  if (isWarden()) {
    createBtn.addEventListener("click", openCreate);
  } else {
    createBtn.classList.add("hidden");
  }
  $("#hostels-search").addEventListener("input", render);
}

async function initHostels() {
  bind();
  await loadHostels();
}

export { initHostels, loadHostels };





