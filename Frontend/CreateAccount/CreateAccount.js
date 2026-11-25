// ===== CreateAccount screen =====
// Backend: Backend/demo/src/main/java/com/mehaul/demo/screens/CreateAccount.java
// Shared helpers (api, esc, showError, todayString, modal) come from ../common/app.js

// ===== Card HTML =====
// v is one row from CreateAccount.java select:
//   { id, name, size, capacity, price, available }

async function create_account() {
  const first_name = document.getElementById("first_name").value;
  const last_name = document.getElementById("last_name").value;
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const password_check = document.getElementById("password_check").value;

  if (password != password_check) {
    return showError("Passwords do no match");
  }

  const btn = document.getElementById("createBtn");

  if (!email) {return showError("Please enter email"); }
  if (!password) {return showError("Please enter password"); }

  btn.disabled = true;

  try {
    await api("CreateAccount", "insert", {
      first_name: first_name,
      last_name: last_name,
      email: email,
      password: password
    });

    document.querySelector(".login-card").innerHTML = 
      "<h1>Check your email</h1>" + 
      "<p>We sent a confirmation link to " + esc(email) + ". " + 
      "Click it, then <a href=\"../Login/Login.html\">log in</a>.</p>";
  } catch (err) {
    console.error(err);
    //showError("Couldn't log in. Please try again.");
    showError(err.message.replace(/^[^:]*:\s*/, ""));
    btn.disabled = false;
  }
}

document.getElementById("createBtn").addEventListener("click", create_account);