// ===== Config =====
const SEARCH_URL = "http://localhost:8080/mehaul/search";

// GUESS: adjust the param names once you know what the backend expects
function buildUrl(type, date) {
  return SEARCH_URL + "?type=" + encodeURIComponent(type) +
    "&date=" + encodeURIComponent(date);
}

// GUESS: map whatever the backend returns into the shape cardHTML uses.
// Change the right-hand side field names to match the real response.
function normalize(row) {
  return {
    id: row.id,
    name: row.name,
    size: row.size,
    capacity: row.capacity,
    price: "$" + Number(row.price).toFixed(2) + " / day",
    photoUrl: row.photoUrl,
    available: row.available === true || row.available === 1,
  };
}

// ===== Mock data (so you can work without the backend) =====
// Set to false once the backend is running and reachable.
const USE_MOCK = false;

// Mirrors the real VehicleType seed data. "category" is the dropdown value.
const MOCK_TYPES = [
  { id: 1, name: "Box Trailer", category: "Trailer", size: "Small", capacity: "2x10x8", price: 79.99 },
  { id: 2, name: "Pickup Truck", category: "Truck", size: "Small", capacity: "2x10x8", price: 99.99 },
  { id: 3, name: "Van", category: "Van", size: "Medium", capacity: "2x10x8", price: 109.99 },
  { id: 4, name: "Box Truck 10'", category: "Truck", size: "Medium", capacity: "2x10x10", price: 139.99 },
  { id: 5, name: "Box Truck 15'", category: "Truck", size: "Large", capacity: "2x10x15", price: 159.99 },
  { id: 6, name: "Box Truck 20'", category: "Truck", size: "Extra Large", capacity: "2x10x20", price: 199.99 },
];

// Fake bookings: type id -> [[start, end], ...] (inclusive)
const MOCK_BOOKED = {
  2: [["2026-11-02", "2026-11-05"]],
  3: [["2026-11-10", "2026-11-12"]],
  5: [["2026-11-01", "2026-11-30"]],
};

async function fetchVehicles(type, date) {
  if (USE_MOCK) {
    await new Promise(r => setTimeout(r, 400));   // pretend the network is slow
    return MOCK_TYPES.filter(t => t.category === type).map(t => ({
      id: t.id, name: t.name, size: t.size, capacity: t.capacity,
      price: t.price, photoUrl: null,
      available: !(MOCK_BOOKED[t.id] || []).some(([s, e]) => date >= s && date <= e),
    }));
  }
  const res = await fetch(buildUrl(type, date));
  if (!res.ok) throw new Error("Server returned " + res.status);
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
    const vehicles = (await fetchVehicles(type, date)).map(normalize);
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