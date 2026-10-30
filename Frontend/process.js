// ===== Config =====
const SEARCH_URL = "http://localhost:8080/mehaul/search";

// GUESS: adjust the param names once you know what the backend expects
function buildUrl(type, date) {
  return SEARCH_URL + "?type=" + encodeURIComponent(type) + "&date=" + encodeURIComponent(date);
}

// Change the right-hand side field names to match the real response.
function normalize(row) {
  return {
    id: row.id,
    name: row.name,
    size: row.size,
    capacity: row.capacity,
    price: row.price,
    photoUrl: row.photoUrl,
    available: row.available,
  };
}

// ===== Helpers =====
// Local date as yyyy-mm-dd (toISOString would use UTC and can be off by a day)
function todayString() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + mm + "-" + dd;
}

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

// ===== Card HTML =====
function cardHTML(v) {
  let pill, button;
  if (v.available) {
    pill = '<span class="pill pill-solid">Available</span>';
    button = '<button type="button" class="btn btn-primary" data-dev data-id="' + esc(v.id) + '">View and Reserve</button>';
  } else {
    pill = '<span class="pill pill-dashed">Unavailable on this day</span>';
    button = '<button type="button" class="btn btn-disabled" disabled>Unavailable</button>';
  }
  const photo = v.photoUrl
    ? '<img src="' + esc(v.photoUrl) + '" alt="' + esc(v.name) + '" style="width:100%;height:150px;object-fit:cover;border-radius:12px;">'
    : '[Vehicle photo]';
  return (
    '<div class="card">' +
    '<div class="photo-box" style="padding:0;overflow:hidden;">' + photo + '</div>' +
    '<div class="card-head"><span class="card-name">' + esc(v.name) + '</span>' + pill + '</div>' +
    '<div class="card-meta"><span>' + esc(v.size) + ' · ' + esc(v.capacity) +
    '</span><span>' + esc(v.price) + '</span></div>' +
    button +
    '</div>'
  );
}

// ===== Search =====
let searchId = 0;   // ignores slow, outdated responses if the user searches twice quickly

async function applyFilters() {
  const type = document.getElementById("type").value;
  const date = document.getElementById("pickup").value;
  const grid = document.getElementById("cards");
  const btn = document.getElementById("searchBtn");

  if (!type) { grid.innerHTML = ""; return showError("Please choose a vehicle type."); }
  if (!date) { grid.innerHTML = ""; return showError("Please choose a pickup date."); }
  if (date < todayString()) { grid.innerHTML = ""; return showError("Pickup date can't be in the past."); }
  showError("");

  const myId = ++searchId;
  btn.disabled = true;
  btn.textContent = "Searching...";
  grid.innerHTML = '<p class="empty">Loading vehicles...</p>';

  try {
    const res = await fetch(buildUrl(type, date));
    if (!res.ok) throw new Error("Server returned " + res.status);
    const vehicles = (await res.json()).map(normalize);
    if (myId !== searchId) return;   // a newer search replaced this one

    grid.innerHTML = vehicles.length
      ? vehicles.map(cardHTML).join("")
      : '<p class="empty">No vehicles found for that type.</p>';
  } catch (err) {
    if (myId !== searchId) return;
    console.error(err);
    grid.innerHTML = "";
    showError("Couldn't load vehicles. Please try again.");
  } finally {
    if (myId === searchId) {
      btn.disabled = false;
      btn.textContent = "Search";
    }
  }
}

// ===== Modal =====
function openModal() { document.getElementById("modal").classList.add("open"); }
function closeModal() { document.getElementById("modal").classList.remove("open"); }

document.addEventListener("click", function (e) {
  if (e.target.matches("[data-dev]")) openModal();
  if (e.target.id === "modalClose" || e.target.id === "modal") closeModal();
});
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") closeModal();
});

// ===== Start =====
document.getElementById("pickup").min = todayString();   // greys out past dates in the picker
document.getElementById("searchBtn").addEventListener("click", applyFilters);