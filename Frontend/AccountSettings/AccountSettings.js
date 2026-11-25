// ===== AccountSettings screen =====
// Backend: Backend/demo/src/main/java/com/mehaul/demo/screens/AccountSettings.java
// Shared helpers (api, esc, showError, todayString, modal) come from ../common/app.js

const user = JSON.parse(sessionStorage.getItem("user") || "null");   // set by Login.js
const $ = id => document.getElementById(id);

// Green "saved" message; "" hides it (errors use showError from app.js)
function showSuccess(msg) {
  $("success").textContent = msg;
  $("success").hidden = !msg;
}

// The server may send a date as "2026-11-10..." or as a number; show yyyy-mm-dd either way
function dateText(d) {
  return typeof d === "number" ? new Date(d).toISOString().slice(0, 10) : String(d).slice(0, 10);
}

// ===== Fill the form with the account's current details =====
async function init() {
  try {
    const me = await api("AccountSettings", "edit", { user_id: user.id });
    $("first_name").value = me.first_name;
    $("last_name").value = me.last_name;
    $("email").value = me.email;
    $("member").textContent = "Member since " + dateText(me.registration_date);
  } catch (err) {
    console.error(err);
    showError("Couldn't load your account. Please try again.");
  }
}

// ===== Save =====
async function save(e) {
  e.preventDefault();   // stay on the page (it's a <form>)
  showError("");
  showSuccess("");

  const changes = {
    user_id: user.id,
    first_name: $("first_name").value.trim(),
    last_name: $("last_name").value.trim(),
    email: $("email").value.trim(),
    new_password: $("new_password").value,
    current_password: $("current_password").value,
  };

  // Quick checks here so the user doesn't wait for the server (it checks again)
  if (!changes.first_name || !changes.last_name) return showError("Please enter your first and last name.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(changes.email)) return showError("Please enter a valid email.");
  if (changes.new_password && changes.new_password.length < 8) return showError("New password must be at least 8 characters.");
  if (changes.new_password !== $("confirm_password").value) return showError("New passwords don't match.");
  if (!changes.current_password) return showError("Enter your current password to save.");

  const btn = $("saveBtn");
  btn.disabled = true;
  btn.textContent = "Saving...";
  let loggingOut = false;

  try {
    const saved = await api("AccountSettings", "update", changes);

    // New password -> log out so they sign back in with it
    if (changes.new_password) {
      loggingOut = true;
      showSuccess("Password changed! Logging you out — sign in with your new password.");
      setTimeout(logout, 1500);
      return;
    }

    // Keep the logged-in user in sync so other screens show the new name
    sessionStorage.setItem("user", JSON.stringify(Object.assign(user, {
      first_name: saved.first_name, last_name: saved.last_name, email: saved.email,
    })));
    $("email").value = saved.email;
    $("current_password").value = "";
    showSuccess("Saved!");
  } catch (err) {
    console.error(err);
    // Server messages look like "AccountSettings.update: Current password is incorrect"
    showError(err.message.replace(/^AccountSettings\.update:\s*/, ""));
  } finally {
    if (!loggingOut) {   // stay disabled while we're about to log out
      btn.disabled = false;
      btn.textContent = "Save changes";
    }
  }
}

function logout() {
  sessionStorage.removeItem("user");
  window.location.href = "../Login/Login.html";
}

// ===== Start =====
if (!user) {
  window.location.href = "../Login/Login.html";   // must be logged in to see settings
} else {
  $("form").addEventListener("submit", save);
  $("logoutBtn").addEventListener("click", logout);
  init();
}
