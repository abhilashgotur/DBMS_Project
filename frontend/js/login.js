import { login, getCurrentUser } from "./auth.js";

const form = document.getElementById("login-form");
const roleInputs = Array.from(document.querySelectorAll('input[name="role"]'));
const idInput = document.getElementById("identifier");
const passwordInput = document.getElementById("password");
const errorEl = document.getElementById("auth-error");
const cancelBtn = document.getElementById("cancel");
const idLabel = document.getElementById("id-label");

function updateIdLabel() {
  const role = getSelectedRole();
  idLabel.textContent = role === "warden" ? "Warden ID" : "Student ID";
  idInput.placeholder = role === "warden" ? "Enter warden ID" : "Enter student ID";
}

function getSelectedRole() {
  const selected = roleInputs.find((input) => input.checked);
  return selected ? selected.value : "student";
}

function showError(message) {
  errorEl.textContent = message;
  errorEl.classList.remove("hidden");
}

function clearError() {
  errorEl.textContent = "";
  errorEl.classList.add("hidden");
}

function redirectAfterLogin(role) {
  if (role === "student") {
    window.location.href = "./index.html#profile";
  } else {
    window.location.href = "./index.html";
  }
}

async function handleSubmit(event) {
  event.preventDefault();
  clearError();
  const role = getSelectedRole();
  const id = idInput.value.trim();
  const password = passwordInput.value;

  if (!id || !password) {
    showError("Please enter both ID and password.");
    return;
  }

  try {
    await login(role, id, password);
    redirectAfterLogin(role);
  } catch (err) {
    showError(err.message || "Login failed. Please try again.");
  }
}

function handleCancel() {
  window.location.href = "./home.html";
}

roleInputs.forEach((input) => {
  input.addEventListener("change", updateIdLabel);
});

form.addEventListener("submit", handleSubmit);
cancelBtn.addEventListener("click", handleCancel);

// If already logged in, skip login page.
const existingSession = getCurrentUser();
if (existingSession) {
  redirectAfterLogin(existingSession.role);
} else {
  updateIdLabel();
}

