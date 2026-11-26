// ===== ForgotPassword screen (opened from "Forgot password?" on Login) =====
// Backend: Backend/demo/src/main/java/com/mehaul/demo/screens/ForgotPassword.java
// Shared helpers (api, showError) come from ../common/app.js
//
// Login sends you here as ForgotPassword.html?email=<what you typed in the email box>

const $ = id => document.getElementById(id);
const email = new URLSearchParams(window.location.search).get("email");

// Green message; "" hides it (errors use showError from app.js)
function showSuccess(msg) {
  $("success").textContent = msg;
  $("success").hidden = !msg;
}

async function savePassword(e) {
  e.preventDefault();   // stay on the page (it's a <form>)
  showError("");

  const new_password = $("new_password").value;

  // Same checks as Account Settings (the server checks again)
  if (new_password.length < 8) return showError("New password must be at least 8 characters.");
  if (new_password !== $("confirm_password").value) return showError("New passwords don't match.");

  const btn = $("saveBtn");
  btn.disabled = true;
  btn.textContent = "Saving...";

  try {
    await api("ForgotPassword", "update", { email, new_password });
    showSuccess("Password changed! Taking you to log in...");
    setTimeout(() => { window.location.href = "../Login/Login.html"; }, 1500);
  } catch (err) {
    console.error(err);
    // Server messages look like "ForgotPassword.update: No account uses that email"
    showError(err.message.replace(/^ForgotPassword\.update:\s*/, ""));
    btn.disabled = false;
    btn.textContent = "Save new password";
  }
}

// ===== Start =====
if (!email) {
  showError("Go back to Log in, type your email, then click Forgot password?");
  $("saveBtn").disabled = true;
} else {
  $("forEmail").textContent = "Resetting the password for " + email;
  $("form").addEventListener("submit", savePassword);
}
