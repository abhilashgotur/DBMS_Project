import { get } from "../http.js";
import { showToast } from "../ui.js";

const container = document.getElementById("profile-content");

function row(label, value) {
  return `
    <div class="profile-row">
      <span class="profile-label">${label}</span>
      <span class="profile-value">${value ?? "-"}</span>
    </div>
  `;
}

function renderProfile(student, fees, visitors) {
  if (!container) return;
  if (!student) {
    container.innerHTML = "<p>Unable to load student profile.</p>";
    return;
  }

  const fullName = [student.first_name, student.middle_name, student.last_name].filter(Boolean).join(" ");
  const feeRows = fees.map(f => {
    const amount = f.amount != null ? Number(f.amount).toFixed(2) : "-";
    const due = f.due_date ? f.due_date.substring(0, 10) : "-";
    return `
    <li>
      <span>#${f.fee_id}</span>
      <span>${amount}</span>
      <span>${f.status}</span>
      <span>${due}</span>
    </li>
  `;
  }).join("") || "<li>No fee records.</li>";

  const visitorRows = visitors.map(v => `
    <li>
      <span>${v.visitor_name}</span>
      <span>${v.relation ?? "-"}</span>
      <span>${v.visit_date?.substring(0, 10) ?? "-"}</span>
    </li>
  `).join("") || "<li>No visitors recorded.</li>";

  container.innerHTML = `
    <div class="profile-section">
      <h3>Student Details</h3>
      <div class="profile-card">
        ${row("Name", fullName)}
        ${row("Age", student.age)}
        ${row("Gender", student.gender)}
        ${row("Course Year", student.course_year)}
        ${row("Email", student.email)}
        ${row("Contact", student.contact_no)}
        ${row("Hostel ID", student.hostel_id)}
        ${row("Room ID", student.room_id)}
      </div>
    </div>
    <div class="profile-section">
      <h3>Fees</h3>
      <ul class="profile-list profile-fees">
        <li class="profile-list-header">
          <span>ID</span><span>Amount</span><span>Status</span><span>Due</span>
        </li>
        ${feeRows}
      </ul>
    </div>
    <div class="profile-section">
      <h3>Visitors</h3>
      <ul class="profile-list profile-visitors">
        <li class="profile-list-header">
          <span>Name</span><span>Relation</span><span>Visited</span>
        </li>
        ${visitorRows}
      </ul>
    </div>
  `;
}

async function initProfile(studentId) {
  if (!studentId) {
    container.innerHTML = "<p>No student ID provided.</p>";
    return;
  }
  try {
    const [student, fees, visitors] = await Promise.all([
      get(`/students/${studentId}`),
      get(`/fees/student/${studentId}`),
      get(`/visitors/student/${studentId}`)
    ]);
    renderProfile(student, fees, visitors);
  } catch (err) {
    showToast("Unable to load profile");
    container.innerHTML = "<p>Unable to load profile details at this time.</p>";
  }
}

export { initProfile };

