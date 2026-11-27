// ===== RentalHistory screen (Self-Contained, Zero-Error Version) =====

let active = [];
let past = [];

function extractDatePart(raw) {
  if (!raw) return "";
  return String(raw).slice(0, 10).trim();
}

function formatDate(raw) {
  const datePart = extractDatePart(raw);
  if (!datePart) return "N/A";
  const parts = datePart.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return esc(datePart);
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function calcDays(pickupRaw, returnRaw) {
  const pStr = extractDatePart(pickupRaw);
  const rStr = extractDatePart(returnRaw);
  if (!pStr || !rStr) return 1;
  const p = new Date(pStr + "T00:00:00");
  const r = new Date(rStr + "T00:00:00");
  const diff = Math.round((r - p) / 86400000);
  return Number.isFinite(diff) && diff >= 1 ? diff : 1;
}

function getVehicleMeta(name) {
  const lower = String(name || "").toLowerCase();
  if (lower.includes("trailer")) return { icon: "🚛", category: "Cargo / Utility Trailer" };
  if (lower.includes("truck") || lower.includes("pickup")) return { icon: "🛻", category: "Pickup / Moving Truck" };
  if (lower.includes("van")) return { icon: "🚐", category: "Cargo / Passenger Van" };
  return { icon: "🚗", category: "Passenger Car / SUV" };
}

function injectHistoryStyles() {
  if (document.getElementById("rentalHistoryStyles")) return;
  const style = document.createElement("style");
  style.id = "rentalHistoryStyles";
  style.textContent = `
    body { font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #111827; margin: 0; padding: 74px 24px 56px; }
    .container { max-width: 960px; margin: 0 auto; }
    #pageTitle { font-size: 30px; font-weight: 800; margin: 0 0 6px; color: #111827; }
    .page-subtitle { font-size: 14.5px; color: #6b7280; margin: 0 0 22px; }
    .stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 24px; }
    @media (max-width: 680px) { .stats-grid { grid-template-columns: 1fr; } }
    .stat-card { background: #fff; border: 1.5px solid #111827; border-radius: 12px; padding: 16px 20px; }
    .stat-label { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #6b7280; margin-bottom: 6px; }
    .stat-value { font-size: 24px; font-weight: 800; color: #111827; }
    .tabs { display: inline-flex; background: #e5e7eb; padding: 4px; border-radius: 10px; margin-bottom: 20px; gap: 4px; }
    .tab { padding: 9px 18px; border: none; border-radius: 8px; background: transparent; font-size: 14px; font-weight: 700; color: #4b5563; cursor: pointer; }
    .tab.active { background: #fff; color: #111827; box-shadow: 0 1px 3px rgba(0,0,0,0.12); }
    #rows { display: flex; flex-direction: column; gap: 16px; }
    .rental-card { background: #fff; border: 1.5px solid #111827; border-radius: 14px; overflow: hidden; box-shadow: 0 3px 8px rgba(0,0,0,0.04); }
    .card-top-bar { background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 10px 20px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 12.5px; color: #4b5563; }
    .conf-badge { font-weight: 700; color: #111827; }
    .card-body { padding: 20px; display: grid; grid-template-columns: 1.4fr 1.3fr 1fr; gap: 20px; align-items: center; }
    @media (max-width: 760px) { .card-body { grid-template-columns: 1fr; } }
    .veh-info { display: flex; align-items: flex-start; gap: 14px; }
    .veh-icon-box { width: 52px; height: 52px; border-radius: 12px; background: #eff6ff; border: 1px solid #bfdbfe; display: flex; align-items: center; justify-content: center; font-size: 26px; flex-shrink: 0; }
    .veh-category { font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #1d4ed8; margin-bottom: 2px; }
    .veh-title { font-size: 18px; font-weight: 800; color: #111827; margin: 0 0 6px; }
    .veh-tags { display: flex; flex-wrap: wrap; gap: 6px; }
    .spec-tag { background: #f3f4f6; color: #374151; font-size: 12px; font-weight: 600; padding: 3px 8px; border-radius: 6px; }
    .trip-details { display: flex; flex-direction: column; gap: 8px; font-size: 13.5px; border-left: 1px solid #e5e7eb; padding-left: 18px; }
    @media (max-width: 760px) { .trip-details { border-left: none; padding-left: 0; border-top: 1px solid #e5e7eb; padding-top: 14px; } }
    .trip-line { display: flex; flex-direction: column; }
    .trip-label { font-size: 11.5px; font-weight: 600; color: #6b7280; }
    .trip-val { font-weight: 700; color: #111827; }
    .billing-box { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; text-align: right; }
    @media (max-width: 760px) { .billing-box { align-items: flex-start; text-align: left; } }
    .status-pill { display: inline-block; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; }
    .status-active { background: #dcfce7; color: #166534; border: 1px solid #86efac; }
    .status-past { background: #f3f4f6; color: #4b5563; border: 1px solid #d1d5db; }
    .rate-breakdown { font-size: 13px; font-weight: 600; color: #374151; }
    .rebook-btn { margin-top: 4px; padding: 8px 14px; background: #1d4ed8; color: #fff; border: none; border-radius: 8px; font-size: 13px; font-weight: 700; text-decoration: none; cursor: pointer; }
    .rebook-btn:hover { background: #1e40af; }
    .cancel-btn { padding: 8px 14px; background: #fff; color: #b91c1c; border: 1.5px solid #b91c1c; border-radius: 8px; font-size: 13px; font-weight: 700; cursor: pointer;}
    .cancel-btn:hover { background: #fef2f2; }
    .cancel-btn:disabled { opacity: 0.6; cursor: wait; }
    .empty { background: #fff; border: 1.5px dashed #d1d5db; border-radius: 14px; padding: 42px 24px; text-align: center; color: #6b7280; font-size: 15px; }
  `;
  document.head.appendChild(style);
}
function rowHTML(r, isEmployee, isActiveTab) {
  const meta = getVehicleMeta(r.vehicle_name);
  const pickupFormatted = formatDate(r.pickup_date);
  const returnFormatted = formatDate(r.return_date);
  const days = calcDays(r.pickup_date, r.return_date);

  const customerTag = isEmployee && r.first_name
    ? `<span class="spec-tag">Renter: ${esc(r.first_name)} ${esc(r.last_name)}</span>`
    : "";

  const canCancel = isActiveTab && !isEmployee && extractDatePart(r.pickup_date) >= todayString();
  const cancelButton = canCancel ? `<button type="button" class="cancel-btn" data-cancel="${esc(r.reservation_id)}">Cancel reservation</button>` : "";

  const statusBadge = isActiveTab
    ? '<span class="status-pill status-active">Confirmed · Active</span>'
    : '<span class="status-pill status-past">Returned · Completed</span>';

  return `
    <div class="rental-card">
      <div class="card-top-bar">
        <span class="conf-badge">Vehicle Unit #${esc(r.vehicle_id)}</span>
        <span>Branch: Waterloo, ON</span>
      </div>
      <div class="card-body">
        <div class="veh-info">
          <div class="veh-icon-box">${meta.icon}</div>
          <div>
            <div class="veh-category">${meta.category}</div>
            <h3 class="veh-title">${esc(r.vehicle_name)}</h3>
            <div class="veh-tags">
              <span class="spec-tag">Unit #${esc(r.vehicle_id)}</span>
              <span class="spec-tag">Standard Insurance Included</span>
              ${customerTag}
            </div>
          </div>
        </div>
        <div class="trip-details">
          <div class="trip-line">
            <span class="trip-label">PICKUP DATE &amp; TIME</span>
            <span class="trip-val">${pickupFormatted} · 9:00 AM</span>
          </div>
          <div class="trip-line">
            <span class="trip-label">SCHEDULED RETURN</span>
            <span class="trip-val">${returnFormatted} · 5:00 PM</span>
          </div>
        </div>
        <div class="billing-box">
          ${statusBadge}
          <div class="rate-breakdown">${days} ${days === 1 ? "Day" : "Days"} Rental · Unlimited Mileage</div>
          <a href="../BrowseVehicles/BrowseVehicles.html" class="rebook-btn">Rent Again</a>
          ${cancelButton}
        </div>
      </div>
    </div>
  `;
}

function render(list, isEmployee, isActiveTab) {
  const rowsEl = document.getElementById("rows");
  if (!rowsEl) return;
  rowsEl.innerHTML = list.length
    ? list.map(r => rowHTML(r, isEmployee, isActiveTab)).join("")
    : `<p class="empty">No ${isActiveTab ? "active or upcoming" : "past"} rentals found. Click <strong>Menu → Browse Vehicles</strong> to reserve a car, van, truck, or trailer.</p>`;
}

function showTab(which, isEmployee) {
  const isActive = which === "active";
  document.getElementById("tabActive").classList.toggle("active", isActive);
  document.getElementById("tabPast").classList.toggle("active", !isActive);
  render(isActive ? active : past, isEmployee, isActive);
}

async function init() {
  injectHistoryStyles();

  // Ensure main layout exists even if HTML was modified
  let main = document.querySelector("main.container");
  if (!main) {
    main = document.createElement("main");
    main.className = "container";
    document.body.appendChild(main);
  }
  main.innerHTML = `
    <h1 id="pageTitle">My Rental History</h1>
    <p class="page-subtitle" id="pageSubtitle">Track your active reservations, pickup schedules, and past rental receipts.</p>
    <p class="error" id="error" hidden></p>
    <div id="content" hidden>
      <div class="stats-grid" id="statsGrid"></div>
      <div class="tabs">
        <button type="button" id="tabActive" class="tab active">Active &amp; Upcoming</button>
        <button type="button" id="tabPast" class="tab">Past Rentals</button>
      </div>
      <div id="rows"></div>
    </div>
  `;

  const user = JSON.parse(sessionStorage.getItem("user") || "null");
  if (!user) return showError("Please log in to view your rental history.");

  const isEmployee = Boolean(user.is_employee);
  if (isEmployee) {
    document.getElementById("pageTitle").textContent = "Fleet Rental History (Staff)";
    document.getElementById("pageSubtitle").textContent = "Monitor all customer reservations, vehicle assignments, and return schedules.";
  }

  try {
    const rentals = await api("RentalHistory", "load", {
      user_id: user.id,
      is_employee: isEmployee
    }) || [];
    const today = todayString();

    active = rentals.filter(r => extractDatePart(r.return_date) >= today);
    past = rentals.filter(r => extractDatePart(r.return_date) < today);

    document.getElementById("statsGrid").innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Total Reservations</div>
        <div class="stat-value">${rentals.length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Active / Upcoming</div>
        <div class="stat-value">${active.length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Completed Rentals</div>
        <div class="stat-value">${past.length}</div>
      </div>
    `;

    document.getElementById("tabActive").textContent = `Active & Upcoming (${active.length})`;
    document.getElementById("tabPast").textContent = `Past Rentals (${past.length})`;

    document.getElementById("content").hidden = false;
    showTab("active", isEmployee);

    document.getElementById("tabActive").onclick = () => showTab("active", isEmployee);
    document.getElementById("tabPast").onclick = () => showTab("past", isEmployee);
  } catch (err) {
    console.error(err);
    showError("Couldn't load rental history. Please try again.");
  }
}

document.addEventListener("click", async function (e) {
  const btn = e.target.closest("[data-cancel]");
  if(!btn) return;

  if(!confirm("Cancel this reservation? You'll get a cancellation email.")) return;

  const user = JSON.parse(sessionStorage.getItem("user") || "null");
  btn.disabled = true;
  btn.textContent = "Cancelling...";

  try{
    await api("RentalHistory", "delete", { reservation_id: btn.dataset.cancel, user_id: user.id });
    alert("Your reservation was cancelled. A cancellation email will be sent to you soon.");
    init();
  } catch (err) {
    showError("Error cancelling your reservation.\nPlease try again later.");
    btn.disabled = false;
    btn.textContent = "Cancel reservation";
  }
});

init();

if (!document.getElementById("menuScript")) {
  const menuScript = document.createElement("script");
  menuScript.id = "menuScript";
  menuScript.src = "manudropdown.js";
  document.head.appendChild(menuScript);
}
