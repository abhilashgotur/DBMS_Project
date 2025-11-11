function $(sel) { return document.querySelector(sel); }
function $all(sel) { return Array.from(document.querySelectorAll(sel)); }

function show(sectionId) {
  $all(".view").forEach(v => v.classList.add("hidden"));
  const el = document.getElementById(sectionId);
  if (el) el.classList.remove("hidden");
  // nav active
  $all(".nav a").forEach(a => a.classList.remove("active"));
  const link = $all(`.nav a[href="#${sectionId}"]`)[0];
  if (link) link.classList.add("active");
}

// Modal
const modal = $("#modal");
const modalTitle = $("#modal-title");
const modalBody = $("#modal-body");
const modalSave = $("#modal-save");
const modalClose = $("#modal-close");
const modalCancel = $("#modal-cancel");

function openModal(title, bodyHtml, onSave) {
  modalTitle.textContent = title;
  modalBody.innerHTML = bodyHtml;
  modal.classList.remove("hidden");
  modalSave.onclick = async () => {
    try {
      await onSave?.();
      closeModal();
    } catch (_) { /* errors handled upstream */ }
  };
}
function closeModal() { modal.classList.add("hidden"); }
modalClose.onclick = closeModal;
modalCancel.onclick = closeModal;

// Toast
const toast = $("#toast");
let toastTimer = null;
function showToast(message, ms = 2400) {
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add("hidden"), ms);
}

// Simple table renderer
function renderTable(containerId, columns, rows, rowActions) {
  const container = document.getElementById(containerId);
  if (!rows || rows.length === 0) {
    container.innerHTML = `<div style="padding:14px;">No data found.</div>`;
    return;
  }
  const thead = `<thead><tr>${columns.map(c => `<th>${c.label}</th>`).join("")}${rowActions ? "<th>Actions</th>" : ""}</tr></thead>`;
  const tbody = `<tbody>${rows.map(r => {
    const tds = columns.map(c => `<td>${c.format ? c.format(r[c.key], r) : (r[c.key] ?? "")}</td>`).join("");
    const actions = rowActions ? `<td class="actions">${rowActions(r)}</td>` : "";
    return `<tr>${tds}${actions}</tr>`;
  }).join("")}</tbody>`;
  container.innerHTML = `<table>${thead}${tbody}</table>`;
}

export { $, $all, show, openModal, closeModal, showToast, renderTable };





