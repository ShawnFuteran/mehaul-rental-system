// ===== Login screen =====
// Backend: Backend/demo/src/main/java/com/mehaul/demo/screens/Login.java
// Shared helpers (api, esc, showError, todayString, modal) come from ../common/app.js

// ===== Card HTML =====
// v is one row from Login.java select:
//   { id, name, size, capacity, price, available }

async function login() {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const btn = document.getElementById("loginBtn");

  if (!email) {return showError("Please enter email"); }
  if (!password) {return showError("Please enter password"); }

  btn.disabled = true;

  try {
    const user = await api("Login", "select", { email, password });
    sessionStorage.setItem("user", JSON.stringify(user));

    // if you want to reference the session user run this command:
    // const user = JSON.parse(sessionStorage.getItem("user"));

    window.location.href = "../BrowseVehicles/BrowseVehicles.html";
  } catch (err) {
    showError("Incorrect email or password");
    btn.disabled = false;
  }
}


// ===== Forgot password? link (in Login.html) =====
// Sends the email typed above to the ForgotPassword screen, which only asks for a new password
const forgotLink = document.querySelector(".login-links a[data-dev]");
if (forgotLink) {
  forgotLink.removeAttribute("data-dev");   // so it no longer opens the "Under Development" popup
  forgotLink.addEventListener("click", function (e) {
    e.preventDefault();
    const email = document.getElementById("email").value.trim();
    if (!email) return showError("Type your email above, then click Forgot password?");
    window.location.href = "../ForgotPassword/ForgotPassword.html?email=" + encodeURIComponent(email);
  });
}

document.getElementById("loginBtn").addEventListener("click", login);