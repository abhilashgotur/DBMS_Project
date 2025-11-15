import { get, post, put, del } from "../http.js";
import { $, renderTable, openModal, showToast } from "../ui.js";
import { isWarden } from "../auth.js";

let visitors = [];
let students = [];

async function ensureStudents() {
  students = await get("/students/");
}

async function loadVisitors() {
  const period = $("#visitors-period-filter") ? $("#visitors-period-filter").value : "";
  const qs = period ? `?period=${encodeURIComponent(period)}` : "";
  visitors = await get(`/visitors/${qs}`);
  render();
}

function render() {
  const q = $("#visitors-search").value.trim().toLowerCase();
  const rows = visitors.filter(v => !q || (v.visitor_name || "").toLowerCase().includes(q));
  const canEdit = isWarden();
  renderTable("visitors-table", [
    { key: "visitor_id", label: "ID" },
    { key: "student_name", label: "Student" },
    { key: "visitor_name", label: "Visitor" },
    { key: "relation", label: "Relation" },
    { key: "visit_date", label: "Visit Date" },
    { key: "contact_no", label: "Contact" },
    { key: "email", label: "Email" }
  ], rows, canEdit ? (r) => `
    <span class="link" data-act="edit" data-id="${r.visitor_id}">Edit</span>
    <span class="link danger" data-act="delete" data-id="${r.visitor_id}">Delete</span>
  ` : null);
  if (canEdit) {
    document.querySelectorAll('#visitors-table [data-act="edit"]').forEach(el => el.addEventListener("click", () => openEdit(el.dataset.id)));
    document.querySelectorAll('#visitors-table [data-act="delete"]').forEach(el => el.addEventListener("click", () => confirmDelete(el.dataset.id)));
  }
}

function formHtml(v = {}) {
  const studentOptions = students.map(s => {
    const name = [s.first_name, s.middle_name, s.last_name].filter(Boolean).join(" ");
    return `<option value="${s.student_id}" ${String(v.student_id) === String(s.student_id) ? "selected" : ""}>#${s.student_id} ${name}</option>`;
  }).join("");
  return `
    <div class="form-grid">
      <div class="field"><label>Student*</label><select id="v_student_id">${studentOptions}</select></div>
      <div class="field"><label>Visitor Name*</label><input id="v_name" type="text" value="${v.visitor_name ?? ""}"></div>
      <div class="field"><label>Relation</label><input id="v_relation" type="text" value="${v.relation ?? ""}"></div>
      <div class="field"><label>Contact</label><input id="v_contact" type="text" value="${v.contact_no ?? ""}"></div>
      <div class="field"><label>Email</label><input id="v_email" type="email" value="${v.email ?? ""}"></div>
    </div>
  `;
}

function readForm() {
  return {
    student_id: Number($("#v_student_id").value),
    visitor_name: $("#v_name").value.trim(),
    relation: $("#v_relation").value.trim() || null,
    contact_no: $("#v_contact").value.trim() || null,
    email: $("#v_email").value.trim() || null
  };
}

function openCreate() {
  openModal("Add Visitor", formHtml(), async () => {
    const payload = readForm();
    if (!payload.student_id || !payload.visitor_name) { showToast("Student and Visitor Name required"); return; }
    await post("/visitors/", payload);
    showToast("Visitor created");
    await loadVisitors();
  });
}

function findById(id) { return visitors.find(v => String(v.visitor_id) === String(id)); }

function openEdit(id) {
  const v = findById(id);
  openModal(`Edit Visitor #${id}`, formHtml(v), async () => {
    const payload = readForm();
    delete payload.student_id; // backend update doesn't change student_id
    await put(`/visitors/${id}`, payload);
    showToast("Visitor updated");
    await loadVisitors();
  });
}

async function confirmDelete(id) {
  if (!confirm(`Delete visitor #${id}?`)) return;
  await del(`/visitors/${id}`);
  showToast("Visitor deleted");
  await loadVisitors();
}

function bind() {
  const createBtn = $("#btn-visitor-create");
  if (isWarden()) {
    createBtn.addEventListener("click", openCreate);
  } else {
    createBtn.classList.add("hidden");
  }
  $("#visitors-search").addEventListener("input", render);
  const periodEl = $("#visitors-period-filter");
  if (periodEl) periodEl.addEventListener("change", loadVisitors);
}

async function initVisitors() {
  bind();
  await ensureStudents();
  await loadVisitors();
}

export { initVisitors };





