// ===== BrowseVehicles screen =====
// Backend: Backend/demo/src/main/java/com/mehaul/demo/screens/BrowseVehicles.java
// Shared helpers (api, esc, showError, todayString, modal) come from ../common/app.js

// ===== Card HTML =====
// v is one row from BrowseVehicles.java select:
//   { id, name, size, capacity, price, available }
function cardHTML(v) {
  let pill, button;
  if (v.available) {
    pill = '<span class="pill pill-solid">Available</span>';
    button = '<button type="button" class="btn btn-primary" data-view data-id="' + esc(v.id) + '">View and Reserve</button>';
  } else {
    pill = '<span class="pill pill-dashed">Unavailable</span>';
    button = '<button type="button" class="btn btn-disabled" disabled>Unavailable</button>';
  }
  const price = "$" + Number(v.price).toFixed(2) + " / day";
  const photoSrc = "../Assets/" + encodeURIComponent(v.id) + ".png";
  return (
    '<div class="card">' +
      '<div class="photo-box">' + 
        '<img src ="' + photoSrc + '" alt="' + esc(v.name) + '" ' + 
        'onerror="this.replaceWith(document.createTextNode(\'[No photo]\'))">' + 
      '</div>' +
      '<div class="card-head"><span class="card-name">' + esc(v.name) + '</span>' + pill + '</div>' +
      '<div class="card-meta"><span>' + esc(v.size) + ' · ' + esc(v.capacity) +
        '</span><span>' + esc(price) + '</span></div>' +
      button +
    '</div>'
  );
}

// ===== Search =====
let searchId = 0;   // ignores slow, outdated responses if the user searches twice quickly

async function search() {
  const type = document.getElementById("type").value;
  const date = document.getElementById("pickup").value;
  const grid = document.getElementById("cards");
  const btn  = document.getElementById("searchBtn");

  if (!date) { grid.innerHTML = ""; return showError("Please choose a pickup date."); }
  if (date < todayString()) { grid.innerHTML = ""; return showError("Pickup date can't be in the past."); }
  showError("");

  const myId = ++searchId;
  btn.disabled = true;
  btn.textContent = "Searching...";
  grid.innerHTML = '<p class="empty">Loading vehicles...</p>';

  try {
    const vehicles = await api("BrowseVehicles", "select", { type: type, date: date });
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

// ===== Start =====

document.getElementById("cards").addEventListener("click", function (e) {
  if (!e.target.matches("[data-view]")) return;
  const date = document.getElementById("pickup").value;
  window.location.href = "../ViewVehicle/ViewVehicle.html?type_id=" + e.target.dataset.id + "&date=" + date;
});

document.getElementById("pickup").min = todayString();   // greys out past dates in the picker
document.getElementById("pickup").value = todayString();   // default to today
document.getElementById("searchBtn").addEventListener("click", search);
search();
const menuScript = document.createElement("script");
menuScript.src = "../RentalHistory/manudropdown.js";
document.head.appendChild(menuScript);
