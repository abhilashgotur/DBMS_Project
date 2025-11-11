import { get, post, put, del } from "../http.js";
import { $, renderTable, openModal, showToast } from "../ui.js";
import { isWarden } from "../auth.js";

let fees = [];
let students = [];

async function ensureStudents() {
  students = await get("/students/");
}

async function loadFees() {
  const all = await get("/fees/");
  const status = $("#fees-status-filter").value;
  fees = status ? all.filter(f => f.status === status) : all;
  render();
}

function render() {
  const q = $("#fees-search").value.trim().toLowerCase();
  const rows = fees.filter(f => !q || (f.student_name || "").toLowerCase().includes(q));
  const canEdit = isWarden();
  renderTable("fees-table", [
    { key: "fee_id", label: "ID" },
    { key: "student_name", label: "Student" },
    { key: "amount", label: "Amount" },
    { key: "due_date", label: "Due" },
    { key: "paid_date", label: "Paid" },
    { key: "status", label: "Status" }
  ], rows, canEdit ? (r) => {
    if (!r.fee_id) return "";
    return `
      <span class="link" data-act="edit" data-id="${r.fee_id}">Edit</span>
      <span class="link danger" data-act="delete" data-id="${r.fee_id}">Delete</span>
    `;
  } : null);
  if (canEdit) {
    document.querySelectorAll('#fees-table [data-act="edit"]').forEach(el => el.addEventListener("click", () => openEdit(el.dataset.id)));
    document.querySelectorAll('#fees-table [data-act="delete"]').forEach(el => el.addEventListener("click", () => confirmDelete(el.dataset.id)));
  }
}

function studentOptionsHtml(selectedId) {
  return students.map(s => {
    const name = [s.first_name, s.middle_name, s.last_name].filter(Boolean).join(" ");
    return `<option value="${s.student_id}" ${String(selectedId) === String(s.student_id) ? "selected" : ""}>#${s.student_id} ${name}</option>`;
  }).join("");
}

function formHtml(f = {}) {
  return `
    <div class="form-grid">
      <div class="field"><label>Student*</label><select id="f_student_id">${studentOptionsHtml(f.student_id)}</select></div>
      <div class="field"><label>Amount*</label><input id="f_amount" type="number" step="0.01" value="${f.amount ?? ""}"></div>
      <div class="field"><label>Due Date*</label><input id="f_due" type="date" value="${f.due_date ? f.due_date.substring(0,10) : ""}"></div>
      <div class="field"><label>Paid Date</label><input id="f_paid" type="date" value="${f.paid_date ? f.paid_date.substring(0,10) : ""}"></div>
      <div class="field"><label>Status</label>
        <select id="f_status">
          <option ${!f.status || f.status === "Pending" ? "selected" : ""}>Pending</option>
          <option ${f.status === "Paid" ? "selected" : ""}>Paid</option>
        </select>
      </div>
    </div>
  `;
}

function readForm(includeStudent = true) {
  const payload = {
    amount: toNum($("#f_amount").value),
    due_date: $("#f_due").value || null,
    paid_date: $("#f_paid").value || null,
    status: $("#f_status").value
  };
  if (includeStudent) payload.student_id = Number($("#f_student_id").value);
  return payload;
}

function toNum(v) { const n = Number(v); return Number.isFinite(n) ? n : null; }

function openCreate() {
  openModal("Add Fee", formHtml(), async () => {
    const payload = readForm(true);
    if (!payload.student_id || !payload.amount || !payload.due_date) { showToast("Student, Amount, and Due Date are required"); return; }
    await post("/fees/", payload);
    showToast("Fee created");
    await loadFees();
  });
}

function findById(id) { return fees.find(f => String(f.fee_id) === String(id)); }

function openEdit(id) {
  const f = findById(id);
  openModal(`Edit Fee #${id}`, formHtml(f), async () => {
    const payload = readForm(false);
    await put(`/fees/${id}`, payload);
    showToast("Fee updated");
    await loadFees();
  });
}

async function confirmDelete(id) {
  if (!confirm(`Delete fee #${id}?`)) return;
  await del(`/fees/${id}`);
  showToast("Fee deleted");
  await loadFees();
}

function bind() {
  const createBtn = $("#btn-fee-create");
  if (isWarden()) {
    createBtn.addEventListener("click", openCreate);
  } else {
    createBtn.classList.add("hidden");
  }
  $("#fees-search").addEventListener("input", render);
  $("#fees-status-filter").addEventListener("change", loadFees);
}

async function initFees() {
  bind();
  await ensureStudents();
  await loadFees();
}

export { initFees };





