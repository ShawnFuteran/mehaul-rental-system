// ===== Config =====
const API_URL = "http://localhost:8080/mehaul/search";

// Backend sizes are numbers (see VehicleType in the SQL file)
const SIZE_LABELS = { 1: "Small", 2: "Medium", 3: "Large", 4: "Extra Large" };

//  Match the database on the VehicleType name
const CATEGORY_MATCH = {
  Truck:   name => name.includes("Truck"),
  Trailer: name => name.includes("Trailer"),
  Van:     name => name === "Van",
};

// The backend's search endpoint reads ONE table per call:
//   POST /mehaul/search  { "table": "...", "filters": { column: value | {min, max} } }
async function queryTable(table, filters) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ table: table, filters: filters || {} }),
  });
  if (!res.ok) throw new Error(table + ": server returned " + res.status);
  return res.json();
}

// Turns a vehicle from fetchVehicles into the shape the cards use
function normalize(row) {
  return {
    id:        row.id,
    name:      row.name,
    size:      row.size,
    capacity:  row.capacity,
    price:     "$" + Number(row.price).toFixed(2) + " / day",
    photoUrl:  row.photoUrl,
    available: row.available === true || row.available === 1,
  };
}

// ===== Mock data (so you can work without the backend) =====
// true  = fake data, no backend needed
// false = real backend (the Java server must be running)
const USE_MOCK = false;

// Mirrors the real VehicleType seed data. "category" is the dropdown value.
const MOCK_TYPES = [
  { id: 1, name: "Box Trailer",   category: "Trailer", size: "Small",       capacity: "2x10x8",  price: 79.99 },
  { id: 2, name: "Pickup Truck",  category: "Truck",   size: "Small",       capacity: "2x10x8",  price: 99.99 },
  { id: 3, name: "Van",           category: "Van",     size: "Medium",      capacity: "2x10x8",  price: 109.99 },
  { id: 4, name: "Box Truck 10'", category: "Truck",   size: "Medium",      capacity: "2x10x10", price: 139.99 },
  { id: 5, name: "Box Truck 15'", category: "Truck",   size: "Large",       capacity: "2x10x15", price: 159.99 },
  { id: 6, name: "Box Truck 20'", category: "Truck",   size: "Extra Large", capacity: "2x10x20", price: 199.99 },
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

  // Real backend: it only returns raw table rows, so we work out availability here.
  // A reservation covers the chosen day if pickup_date <= date <= return_date.
  const [types, units, statuses, bookings] = await Promise.all([
    queryTable("VehicleType"),
    queryTable("VehicleInventory"),
    queryTable("VehicleStatus"),
    queryTable("ReservationHistory", {
      pickup_date: { max: date },
      return_date: { min: date },
    }),
  ]);

  const availableStatus = statuses.find(s => s.name === "Available");
  const bookedUnitIds = new Set(bookings.map(b => b.vehicle_id));
  const matchesCategory = CATEGORY_MATCH[type];

  return types
    .filter(t => matchesCategory && matchesCategory(t.name))
    .sort((a, b) => a.size - b.size || a.name.localeCompare(b.name))
    .map(t => ({
      id: t.id,
      name: t.name,
      size: SIZE_LABELS[t.size] || "Unknown size",
      capacity: t.capacity,
      price: t.price,
      photoUrl: null,   // no photo column in the database yet
      // available = at least one unit of this type is "Available" and not booked that day
      available: !!availableStatus && units.some(u =>
        u.type_id === t.id &&
        u.status === availableStatus.id &&
        !bookedUnitIds.has(u.id)
      ),
    }));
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
  const btn  = document.getElementById("searchBtn");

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
function openModal()  { document.getElementById("modal").classList.add("open"); }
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