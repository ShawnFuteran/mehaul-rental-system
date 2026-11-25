const REASONS = { 1: "Moving", 2: "Working", 3: "Other" };

let allRows = [];
let selectedIdx = null;
let sortKey = "date_reserved";
let sortDir = -1;

function dateOnly(v) {
  if (v == null || v === "") return "";
  if (typeof v === "number") {
    const d = new Date(v);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  return String(v).slice(0, 10);
}

function daysBetween(a, b) {
  if (!a || !b) return null;
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

function statusOf(pickup, ret, today) {
  if (pickup && pickup > today) return "upcoming";
  if (ret && ret < today) return "past";
  return "active";
}


function prepare(rows) {
  const today = todayString();
  return rows.map(function (r, i) {
    const pickup = dateOnly(r.pickup_date);
    const ret = dateOnly(r.return_date);
    const reserved = dateOnly(r.date_reserved);
    const diff = daysBetween(pickup, ret);
    return Object.assign({}, r, {
      _i: i,
      pickup_date: pickup,
      return_date: ret,
      reserved_day: reserved,
      days: diff == null ? null : Math.max(1, diff),
      lead: daysBetween(reserved, pickup),
      status: statusOf(pickup, ret, today),
      reason_name: REASONS[r.rental_reason] || "Unknown",
    });
  });
}
function val(id) {
  return document.getElementById(id).value.trim();
}

function filtered() {
  const text = val("fText").toLowerCase();
  const vehicle = val("fVehicle");
  const user = val("fUser");
  const reason = val("fReason");
  const status = val("fStatus");
  const from = val("fFrom");
  const to = val("fTo");

  return allRows.filter(function (r) {
    if (vehicle && String(r.vehicle_id) !== vehicle) return false;
    if (user && String(r.user_id) !== user) return false;
    if (reason && String(r.rental_reason) !== reason) return false;
    if (status && r.status !== status) return false;
    if (from && r.pickup_date < from) return false;
    if (to && r.pickup_date > to) return false;
    if (text) {
      const hay = [r.id, r.vehicle_id, r.user_id, r.pickup_date, r.return_date, r.date_reserved, r.reason_name, r.status]
        .join(" ").toLowerCase();
      if (!hay.includes(text)) return false;
    }
    return true;
  });
}

function sorted(rows) {
  return rows.slice().sort(function (a, b) {
    let x = a[sortKey], y = b[sortKey];
    if (x == null) return 1;
    if (y == null) return -1;
    if (typeof x === "number" || !isNaN(Number(x)) && x !== "") { x = Number(x); y = Number(y); }
    return (x < y ? -1 : x > y ? 1 : 0) * sortDir;
  });
}

function tag(status) {
  return '<span class="tag tag-' + status + '">' + status.toUpperCase() + "</span>";
}

function rowHTML(r) {
  return (
    '<tr data-i="' + r._i + '"' + (r._i === selectedIdx ? ' class="selected"' : "") + ">" +
      "<td>" + esc(r.id) + "</td>" +
      "<td>#" + esc(r.vehicle_id) + "</td>" +
      "<td>#" + esc(r.user_id) + "</td>" +
      "<td>" + esc(r.pickup_date) + "</td>" +
      "<td>" + esc(r.return_date) + "</td>" +
      '<td class="num">' + esc(r.days == null ? "—" : r.days) + "</td>" +
      "<td>" + tag(r.status) + "</td>" +
    "</tr>"
  );
}

function renderTable() {
  const rows = sorted(filtered());
  const body = document.getElementById("results");
  document.getElementById("resultCount").textContent = rows.length + " of " + allRows.length;

  body.innerHTML = rows.length
    ? rows.map(rowHTML).join("")
    : '<tr><td colspan="7" class="empty">No reservations match these filters.</td></tr>';

  document.querySelectorAll(".results th[data-sort]").forEach(function (th) {
    th.textContent = th.textContent.replace(/ [▲▼]$/, "");
    if (th.dataset.sort === sortKey) th.textContent += sortDir === 1 ? " ▲" : " ▼";
  });
}

function detailRow(label, value) {
  return "<tr><th>" + esc(label) + "</th><td>" + value + "</td></tr>";
}
function section(label) {
  return '<tr class="section"><th colspan="2">' + esc(label) + "</th></tr>";
}
function plural(n, word) {
  return n + " " + word + (Math.abs(n) === 1 ? "" : "s");
}

function renderDetail() {
  const box = document.getElementById("detail");
  const r = allRows.find(function (x) { return x._i === selectedIdx; });

  if (!r) {
    document.getElementById("detailIndex").textContent = "";
    box.innerHTML = '<p class="detail-empty">Select a reservation to see its details.</p>';
    return;
  }

  const today = todayString();
  let timing;
  if (r.status === "upcoming") timing = "Pickup in " + plural(daysBetween(today, r.pickup_date), "day");
  else if (r.status === "past") timing = "Returned " + plural(daysBetween(r.return_date, today), "day") + " ago";
  else timing = "Due back in " + plural(daysBetween(today, r.return_date), "day");

  let html =
    "<table>" +
      section("Reservation") +
      detailRow("Reservation ID", esc(r.id)) +
      detailRow("Status", tag(r.status)) +
      detailRow("Timing", esc(timing)) +
      detailRow("Reason", esc(r.reason_name) + " (" + esc(r.rental_reason) + ")") +
      section("Parties") +
      detailRow("Vehicle ID", "#" + esc(r.vehicle_id)) +
      detailRow("User ID", "#" + esc(r.user_id)) +
      section("Dates") +
      detailRow("Date reserved", esc(r.date_reserved)) +
      detailRow("Pickup date", esc(r.pickup_date)) +
      detailRow("Return date", esc(r.return_date)) +
      detailRow("Rental length", esc(r.days == null ? "—" : plural(r.days, "day"))) +
      detailRow("Booked ahead", esc(r.lead == null ? "—" : plural(r.lead, "day")));

  const shown = ["id", "vehicle_id", "user_id", "date_reserved", "pickup_date", "return_date", "rental_reason"];
  const extra = Object.keys(r).filter(function (k) {
    return k[0] !== "_" && !shown.includes(k) && !["reserved_day", "days", "lead", "status", "reason_name"].includes(k);
  });
  if (extra.length) {
    html += section("Other fields");
    extra.forEach(function (k) { html += detailRow(k, esc(r[k])); });
  }

  html +=
    "</table>" +
    '<div class="detail-actions">' +
      '<button type="button" class="btn btn-outline" data-dev>View vehicle</button>' +
      '<button type="button" class="btn btn-outline" data-dev>View user</button>' +
    "</div>" +
    '<div class="maint">' +
      '<div class="maint-head"><span>Maintenance</span><span class="count" id="maintCount"></span></div>' +
      '<div id="maintList"><p class="detail-empty">Loading maintenance history...</p></div>' +
      '<div class="detail-actions">' +
        '<button type="button" class="btn btn-outline" id="maintAllBtn">All for vehicle #' + esc(r.vehicle_id) + "</button>" +
        '<button type="button" class="btn btn-outline" id="maintNewBtn">Add maintenance</button>' +
      "</div>" +
    "</div>";

  box.innerHTML = html;
  document.getElementById("detailIndex").textContent = "#" + r.id;

  document.getElementById("maintAllBtn").addEventListener("click", function () {
    location.href = maintUrl({ vehicle_id: r.vehicle_id });
  });
  document.getElementById("maintNewBtn").addEventListener("click", function () {
    location.href = maintUrl({ order_id: r.id, new: 1 });
  });
  document.getElementById("maintList").addEventListener("click", function (e) {
    const item = e.target.closest("[data-mid]");
    if (item) location.href = maintUrl({ vehicle_id: r.vehicle_id, id: item.dataset.mid });
  });

  renderMaintenance(r);
}

// ===== Maintenance history for the selected reservation =====
const MAINT_LEVELS = { 1: "Check", 2: "Minor", 3: "Major" };
const maintCache = {}; // vehicle_id -> Promise of records

function maintUrl(params) {
  return "../MaintenanceHistory/MaintenanceHistory.html?" + new URLSearchParams(params).toString();
}

function maintFor(vehicleId) {
  if (!maintCache[vehicleId]) {
    maintCache[vehicleId] = api("MaintenanceHistory", "select", { vehicle_id: vehicleId }).catch(function (err) {
      delete maintCache[vehicleId]; // let the next click retry
      throw err;
    });
  }
  return maintCache[vehicleId];
}

// First line of the markdown report that isn't a heading, for a one-line preview
function reportSnippet(md) {
  const line = String(md || "").split(/\r?\n/).map(function (l) {
    return l.replace(/^\s*([-*]|\d+[.)])\s+/, "").replace(/[*`]/g, "").trim();
  }).find(function (l) { return l && !l.startsWith("#") && !/^-{3,}$/.test(l); });
  return line || "(no notes)";
}

function maintItemHTML(m) {
  const est = dateOnly(m.est_complete_date);
  const status = est && est < todayString() ? "complete" : "open";
  return (
    '<button type="button" class="maint-item" data-mid="' + esc(m.id) + '">' +
      '<span class="maint-line">' +
        '<span class="tag tag-l' + esc(m.maintenance_level) + '">' + esc(MAINT_LEVELS[m.maintenance_level] || "Level " + m.maintenance_level) + "</span> " +
        '<span class="tag tag-' + status + '">' + status.toUpperCase() + "</span> " +
        "<b>#" + esc(m.id) + "</b> · " + esc(est || "—") + " · " + esc(m.employee_name) +
      "</span>" +
      '<span class="maint-snip">' + esc(reportSnippet(m.report_md)) + "</span>" +
    "</button>"
  );
}

async function renderMaintenance(r) {
  let records;
  try {
    records = await maintFor(r.vehicle_id);
  } catch (err) {
    console.error(err);
    if (selectedIdx !== r._i) return;
    document.getElementById("maintList").innerHTML =
      '<p class="detail-empty">Couldn\'t load maintenance history. ' + esc(err.message) + "</p>";
    return;
  }
  if (selectedIdx !== r._i) return; // user picked another reservation while this loaded

  const mine = records.filter(function (m) { return String(m.order_id) === String(r.id); });
  const others = records.filter(function (m) { return String(m.order_id) !== String(r.id); });

  document.getElementById("maintCount").textContent =
    plural(mine.length, "record") + " · " + records.length + " on vehicle";

  let html = '<div class="maint-sub">This reservation</div>';
  html += mine.length
    ? mine.map(maintItemHTML).join("")
    : '<p class="detail-empty">No maintenance logged for this reservation.</p>';
  if (others.length) {
    html += '<div class="maint-sub">Other records on vehicle #' + esc(r.vehicle_id) + "</div>";
    html += others.map(maintItemHTML).join("");
  }
  document.getElementById("maintList").innerHTML = html;
}

function select(i) {
  selectedIdx = i;
  renderTable();
  renderDetail();
  const tr = document.querySelector('#results tr[data-i="' + i + '"]');
  if (tr) tr.scrollIntoView({ block: "nearest" });
}

async function load() {
  const btn = document.getElementById("reloadBtn");
  btn.disabled = true;
  btn.textContent = "Loading...";
  document.getElementById("results").innerHTML = '<tr><td colspan="7" class="empty">Loading reservations...</td></tr>';
  showError("");

  try {
    const rows = await api("ReservationHistory", "select", {});
    Object.keys(maintCache).forEach(function (k) { delete maintCache[k]; });
    allRows = prepare(rows);
    selectedIdx = null;
    renderTable();
    renderDetail();
  } catch (err) {
    console.error(err);
    allRows = [];
    document.getElementById("results").innerHTML = "";
    document.getElementById("resultCount").textContent = "";
    showError("Couldn't load reservation history. " + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Reload";
  }
}

["fText", "fVehicle", "fUser", "fReason", "fStatus", "fFrom", "fTo"].forEach(function (id) {
  document.getElementById(id).addEventListener("input", renderTable);
});

document.getElementById("clearBtn").addEventListener("click", function () {
  document.querySelectorAll(".filters input, .filters select").forEach(function (el) { el.value = ""; });
  renderTable();
});
document.getElementById("reloadBtn").addEventListener("click", load);

document.getElementById("results").addEventListener("click", function (e) {
  const tr = e.target.closest("tr[data-i]");
  if (tr) select(Number(tr.dataset.i));
});

document.querySelector(".results thead").addEventListener("click", function (e) {
  const th = e.target.closest("th[data-sort]");
  if (!th) return;
  if (sortKey === th.dataset.sort) sortDir = -sortDir;
  else { sortKey = th.dataset.sort; sortDir = 1; }
  renderTable();
});
document.addEventListener("keydown", function (e) {
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  if (e.target.matches("input, select")) return;
  const trs = Array.from(document.querySelectorAll("#results tr[data-i]"));
  if (!trs.length) return;
  e.preventDefault();
  let pos = trs.findIndex(function (tr) { return Number(tr.dataset.i) === selectedIdx; });
  pos = e.key === "ArrowDown" ? Math.min(trs.length - 1, pos + 1) : Math.max(0, pos - 1);
  select(Number(trs[pos].dataset.i));
});

load();
