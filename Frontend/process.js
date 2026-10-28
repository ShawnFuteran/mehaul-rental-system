// ===== Config: the pools each generated vehicle draws from =====
const TYPES    = ["Truck", "Van", "Trailer"];
const SIZES    = ["Small", "Medium", "Large"];
const STATUSES = ["available", "available", "notready", "unavailable"]; // weighted toward available

const BATCH = 3;   // how many new cards to add each time
let count = 0;     // how many vehicles have been generated so far
let activeType = "All types";
let activeSize = "Any size";

// ===== Make one vehicle on demand =====
// Instead of a fixed list, each call invents the next numbered vehicle.
function makeVehicle(n) {
  const type   = TYPES[n % TYPES.length];
  const size   = SIZES[n % SIZES.length];
  const status = STATUSES[n % STATUSES.length];
  const label  = (type === "Trailer") ? "[Trailer Name] #" + n : "[Vehicle Name] #" + n;
  return { name: label, type, size, capacity: "[capacity]", price: "[$ per day]", status };
}

// ===== Build one card's HTML =====
function cardHTML(v) {
  let pill, button;
  if (v.status === "available") {
    pill = '<span class="pill pill-solid">Available</span>';
    button = '<button type="button" class="btn btn-primary" data-dev>View and Reserve</button>';
  } else if (v.status === "notready") {
    pill = '<span class="pill pill-dashed">Not Ready Yet</span>';
    button = '<button type="button" class="btn btn-outline" data-dev>Reserve and notify me</button>';
  } else {
    pill = '<span class="pill pill-dashed">Unavailable on these days</span>';
    button = '<button type="button" class="btn btn-disabled" disabled>Unavailable</button>';
  }
  return (
    '<div class="card">' +
      '<div class="photo-box">[Vehicle photo]</div>' +
      '<div class="card-head"><span class="card-name">' + v.name + '</span>' + pill + '</div>' +
      '<div class="card-meta"><span>' + v.type + ' · ' + v.size + ' · ' + v.capacity +
        '</span><span>' + v.price + '</span></div>' +
      button +
    '</div>'
  );
}

// ===== Does a generated vehicle pass the current filters? =====
function matches(v) {
  const typeOk = (activeType === "All types") || (v.type === activeType);
  const sizeOk = (activeSize === "Any size")  || (v.size === activeSize);
  return typeOk && sizeOk;
}

// ===== Add the next batch of matching vehicles =====
function loadMore() {
  const grid = document.getElementById("cards");
  let added = 0;
  let safety = 0;                 // stops a runaway loop if filters are very narrow
  while (added < BATCH && safety < 200) {
    const v = makeVehicle(count);
    count++;
    safety++;
    if (matches(v)) {
      grid.insertAdjacentHTML("beforeend", cardHTML(v));
      added++;
    }
  }
}

// ===== Search button: reset and start fresh with new filters =====
function applyFilters() {
  activeType = document.getElementById("type").value;
  activeSize = document.getElementById("size").value;
  count = 0;
  document.getElementById("cards").innerHTML = "";
  loadMore();
}

// ===== Infinite scroll =====
// Load another batch whenever the user nears the bottom of the page.
function maybeLoadMore() {
  const nearBottom = window.innerHeight + window.scrollY >= document.body.offsetHeight - 300;
  if (nearBottom) loadMore();
}

// On load (and on resize) keep adding until the page is tall enough to scroll.
// Without this, a short page never overflows, so scrolling can't start.
function fillScreen() {
  let guard = 0;
  while (document.body.offsetHeight <= window.innerHeight + 300 && guard < 60) {
    loadMore();
    guard++;
  }
}

window.addEventListener("scroll", maybeLoadMore);
window.addEventListener("resize", fillScreen);

// ===== Modal popup =====
function openModal()  { document.getElementById("modal").classList.add("open"); }
function closeModal() { document.getElementById("modal").classList.remove("open"); }

document.addEventListener("click", function (e) {
  if (e.target.matches("[data-dev]")) openModal();
  if (e.target.id === "modalClose") closeModal();
  if (e.target.id === "modal") closeModal();
});
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") closeModal();
});

// ===== Start =====
document.getElementById("searchBtn").addEventListener("click", function () {
  applyFilters();
  fillScreen();   // after filtering, refill the screen so scrolling still works
});
fillScreen();     // first load: fill the page, then scroll keeps adding