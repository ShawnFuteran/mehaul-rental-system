// ===== Shared code for every screen =====
// Load before the screen's own .js:
//   <script src="../common/app.js"></script>
//   <script src="MyScreen.js"></script>

// ===== Config =====
const API_BASE = "http://localhost:8080";

// ===== Talking to the backend =====
// Calls one action on a screen's Java file and returns what it sent back.
//   api("BrowseVehicles", "select", { type: "Truck", date: "2026-11-05" })
//   -> POST /api/BrowseVehicles/select  -> BrowseVehicles.java select(vars)
// Actions: "load", "select", "add", "insert", "edit", "update", "delete"
//   add / edit    = get what the form needs (before the user fills it in)
//   insert/update = save what the user filled in
// Throws an Error with the server's message if the call fails.
async function api(screen, action, clientvars = {}) {
  const res = await fetch(API_BASE + "/api/" + screen + "/" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(clientvars),
  });
  if (!res.ok) {
    let message = res.status + " " + res.statusText;
    try { message = (await res.json()).message || message; } catch (e) {}
    throw new Error(screen + "." + action + ": " + message);
  }
  return res.json();
}

// ===== Helpers =====
// Local date as yyyy-mm-dd (toISOString would use UTC and can be off by a day)
function todayString() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + mm + "-" + dd;
}

// Shows a message in the page's <p class="error" id="error" hidden></p>; "" hides it
function showError(msg) {
  const el = document.getElementById("error");
  el.textContent = msg;
  el.hidden = !msg;
}

// Backend data goes into innerHTML, so escape it
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, c => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

// ===== "Under Development" popup =====
// Any element with a data-dev attribute opens it. The page needs the
// <div class="modal-overlay" id="modal"> markup (see BrowseVehicles.html).
function openModal()  { document.getElementById("modal").classList.add("open"); }
function closeModal() { document.getElementById("modal").classList.remove("open"); }

document.addEventListener("click", function (e) {
  if (e.target.matches("[data-dev]")) openModal();
  if (e.target.id === "modalClose" || e.target.id === "modal") closeModal();
});
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && document.getElementById("modal")) closeModal();
});
