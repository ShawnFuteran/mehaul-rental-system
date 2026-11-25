// ===== Maintenance History (employee) =====
// Backend: Backend/demo/src/main/java/com/mehaul/demo/employeescreens/MaintenanceHistory.java
// Shared helpers (api, esc, showError, todayString, modal) come from Frontend/common/app.js
//
// Open with ?vehicle_id=3 or ?order_id=12 to start filtered to one vehicle / order
// (e.g. linked from Reservation History).

let allRows = [];
let lookups = { orders: [], employees: [], levels: {} };
let selectedId = null;
let mode = "view"; // "view" | "new" | "edit"
let dirty = false; // form has unsaved changes
let sortKey = "est_complete_date";
let sortDir = -1;

// ===== Small helpers =====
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

function plural(n, word) {
  return n + " " + word + (Math.abs(n) === 1 ? "" : "s");
}

function val(id) {
  return document.getElementById(id).value.trim();
}

function levelName(level) {
  return lookups.levels[level] || "Level " + level;
}

function employeeLabel(e) {
  return e.first_name + " " + e.last_name + " (#" + e.id + ")";
}

function orderLabel(o) {
  return "#" + o.id + " · Vehicle #" + o.vehicle_id + " (" + o.vehicle_name + ") · " +
    dateOnly(o.pickup_date) + " → " + dateOnly(o.return_date) + " · User #" + o.user_id;
}

function showNotice(msg) {
  const el = document.getElementById("notice");
  el.textContent = msg;
  el.hidden = !msg;
  if (msg) setTimeout(function () { if (el.textContent === msg) showNotice(""); }, 3000);
}

// ===== Tiny markdown renderer (headings, lists, bold, italic, code, rules) =====
// Escapes first, so only the tags added here end up as HTML.
function inlineMd(s) {
  return s
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
}

function renderMd(src) {
  const lines = esc(src).split(/\r?\n/);
  let html = "";
  let list = null;
  let para = [];

  function flushPara() {
    if (para.length) html += "<p>" + inlineMd(para.join(" ")) + "</p>";
    para = [];
  }
  function closeList() {
    if (list) html += "</" + list + ">";
    list = null;
  }
  function listItem(type, text) {
    flushPara();
    if (list !== type) { closeList(); html += "<" + type + ">"; list = type; }
    html += "<li>" + inlineMd(text) + "</li>";
  }

  lines.forEach(function (line) {
    let m;
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) { flushPara(); closeList(); html += "<hr>"; }
    else if ((m = line.match(/^(#{1,3})\s+(.*)$/))) {
      flushPara(); closeList();
      html += "<h" + m[1].length + ">" + inlineMd(m[2]) + "</h" + m[1].length + ">";
    }
    else if ((m = line.match(/^\s*[-*]\s+(.*)$/))) listItem("ul", m[1]);
    else if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) listItem("ol", m[1]);
    else if (!line.trim()) { flushPara(); closeList(); }
    else { closeList(); para.push(line.trim()); }
  });
  flushPara();
  closeList();
  return html || '<p class="detail-empty">(empty report)</p>';
}

// ===== Data =====
function prepare(rows) {
  const today = todayString();
  return rows.map(function (r) {
    const est = dateOnly(r.est_complete_date);
    return Object.assign({}, r, {
      est_complete_date: est,
      pickup_date: dateOnly(r.pickup_date),
      return_date: dateOnly(r.return_date),
      status: est && est < today ? "complete" : "open",
      level_name: levelName(r.maintenance_level),
    });
  });
}

function filtered() {
  const text = val("fText").toLowerCase();
  const vehicle = val("fVehicle");
  const order = val("fOrder");
  const employee = val("fEmployee");
  const level = val("fLevel");
  const status = val("fStatus");
  const from = val("fFrom");

  return allRows.filter(function (r) {
    if (vehicle && String(r.vehicle_id) !== vehicle) return false;
    if (order && String(r.order_id) !== order) return false;
    if (employee && String(r.employee_id) !== employee) return false;
    if (level && String(r.maintenance_level) !== level) return false;
    if (status && r.status !== status) return false;
    if (from && r.est_complete_date < from) return false;
    if (text) {
      const hay = [r.id, r.vehicle_id, r.vehicle_name, r.order_id, r.employee_name, r.level_name,
        r.est_complete_date, r.status, r.report_md].join(" ").toLowerCase();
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
    if (typeof x === "number" || (!isNaN(Number(x)) && x !== "")) { x = Number(x); y = Number(y); }
    return (x < y ? -1 : x > y ? 1 : 0) * sortDir;
  });
}

// ===== Results table =====
function statusTag(status) {
  return '<span class="tag tag-' + status + '">' + status.toUpperCase() + "</span>";
}
function levelTag(level) {
  return '<span class="tag tag-l' + esc(level) + '">' + esc(levelName(level)) + "</span>";
}

function rowHTML(r) {
  return (
    '<tr data-id="' + esc(r.id) + '"' + (r.id === selectedId ? ' class="selected"' : "") + ">" +
      "<td>" + esc(r.id) + "</td>" +
      "<td>#" + esc(r.vehicle_id) + " " + esc(r.vehicle_name) + "</td>" +
      "<td>#" + esc(r.order_id) + "</td>" +
      "<td>" + esc(r.employee_name) + "</td>" +
      "<td>" + levelTag(r.maintenance_level) + "</td>" +
      "<td>" + esc(r.est_complete_date) + "</td>" +
      "<td>" + statusTag(r.status) + "</td>" +
    "</tr>"
  );
}

function renderTable() {
  const rows = sorted(filtered());
  const body = document.getElementById("results");
  document.getElementById("resultCount").textContent = rows.length + " of " + allRows.length;

  body.innerHTML = rows.length
    ? rows.map(rowHTML).join("")
    : '<tr><td colspan="7" class="empty">No maintenance records match these filters.</td></tr>';

  document.querySelectorAll(".results th[data-sort]").forEach(function (th) {
    th.textContent = th.textContent.replace(/ [▲▼]$/, "");
    if (th.dataset.sort === sortKey) th.textContent += sortDir === 1 ? " ▲" : " ▼";
  });
}

// ===== Detail panel (view mode) =====
function detailRow(label, value) {
  return "<tr><th>" + esc(label) + "</th><td>" + value + "</td></tr>";
}
function section(label) {
  return '<tr class="section"><th colspan="2">' + esc(label) + "</th></tr>";
}

function renderDetail() {
  const box = document.getElementById("detail");
  document.getElementById("layout").classList.toggle("editing", mode !== "view");

  if (mode !== "view") return renderForm();

  document.getElementById("detailTitle").textContent = "Maintenance Detail";
  const r = allRows.find(function (x) { return x.id === selectedId; });

  if (!r) {
    document.getElementById("detailIndex").textContent = "";
    box.innerHTML = '<p class="detail-empty">Select a maintenance record to see its details.</p>';
    return;
  }

  const today = todayString();
  const diff = daysBetween(today, r.est_complete_date);
  let timing = "—";
  if (diff != null) {
    if (diff > 0) timing = "Due in " + plural(diff, "day");
    else if (diff === 0) timing = "Due today";
    else timing = "Finished " + plural(-diff, "day") + " ago";
  }

  box.innerHTML =
    "<table>" +
      section("Maintenance") +
      detailRow("Record ID", esc(r.id)) +
      detailRow("Status", statusTag(r.status)) +
      detailRow("Level", levelTag(r.maintenance_level) + " (" + esc(r.maintenance_level) + ")") +
      detailRow("Est. complete", esc(r.est_complete_date)) +
      detailRow("Timing", esc(timing)) +
      detailRow("Employee", esc(r.employee_name) + " (#" + esc(r.employee_id) + ")") +
      section("Vehicle & order") +
      detailRow("Vehicle", "#" + esc(r.vehicle_id) + " " + esc(r.vehicle_name)) +
      detailRow("Order ID", "#" + esc(r.order_id)) +
      detailRow("Customer ID", "#" + esc(r.customer_id)) +
      detailRow("Rental", esc(r.pickup_date) + " → " + esc(r.return_date)) +
      section("Report") +
    "</table>" +
    '<div class="report">' + renderMd(r.report_md) + "</div>" +
    '<div class="detail-actions">' +
      '<button type="button" class="btn btn-primary" id="editBtn">Edit</button>' +
      '<button type="button" class="btn btn-outline" id="vehicleHistBtn">Vehicle history</button>' +
      '<button type="button" class="btn btn-danger" id="deleteBtn">Delete</button>' +
    "</div>";

  document.getElementById("detailIndex").textContent = "#" + r.id;
  document.getElementById("editBtn").addEventListener("click", function () { startEdit(r); });
  document.getElementById("deleteBtn").addEventListener("click", function () { remove(r); });
  document.getElementById("vehicleHistBtn").addEventListener("click", function () {
    clearFilters();
    document.getElementById("fVehicle").value = r.vehicle_id;
    renderTable();
  });
}

// ===== Detail panel (create / edit form) =====
let formValues = {};

function blankForm() {
  const user = JSON.parse(sessionStorage.getItem("user") || "null");
  const me = user && lookups.employees.find(function (e) { return e.id === user.id; });
  const params = new URLSearchParams(location.search);
  const presetOrder = params.get("order_id") || val("fOrder");
  return {
    order_id: lookups.orders.some(function (o) { return String(o.id) === presetOrder; }) ? presetOrder : "",
    employee_id: me ? String(me.id) : "",
    maintenance_level: "1",
    est_complete_date: todayString(),
    report_md: "## Summary\n\n\n## Work done\n- \n\n## Notes\n",
  };
}

function startNew() {
  if (!confirmDiscard()) return;
  mode = "new";
  formValues = blankForm();
  dirty = false;
  renderDetail();
}

function startEdit(r) {
  mode = "edit";
  formValues = {
    id: r.id,
    order_id: String(r.order_id),
    employee_id: String(r.employee_id),
    maintenance_level: String(r.maintenance_level),
    est_complete_date: r.est_complete_date,
    report_md: r.report_md || "",
  };
  dirty = false;
  renderDetail();
}

function options(items, valueOf, labelOf, selected, placeholder) {
  let html = placeholder ? '<option value="">' + esc(placeholder) + "</option>" : "";
  items.forEach(function (it) {
    const v = String(valueOf(it));
    html += '<option value="' + esc(v) + '"' + (v === String(selected) ? " selected" : "") + ">" + esc(labelOf(it)) + "</option>";
  });
  return html;
}

function vehicleForOrder(orderId) {
  const o = lookups.orders.find(function (x) { return String(x.id) === String(orderId); });
  return o ? "#" + o.vehicle_id + " " + o.vehicle_name : "(pick an order)";
}

function renderForm() {
  const v = formValues;
  const box = document.getElementById("detail");
  document.getElementById("detailTitle").textContent = mode === "new" ? "New Maintenance Record" : "Edit Maintenance Record";
  document.getElementById("detailIndex").textContent = mode === "edit" ? "#" + v.id : "";

  const levels = Object.keys(lookups.levels).map(Number).sort();

  box.innerHTML =
    '<form class="mh-form" id="mhForm" autocomplete="off">' +
      '<div class="field wide">' +
        '<label for="mOrder">Order (from order history)</label>' +
        '<select id="mOrder" required>' + options(lookups.orders, function (o) { return o.id; }, orderLabel, v.order_id, "Select an order…") + "</select>" +
      "</div>" +
      '<div class="field">' +
        '<label for="mVehicle">Vehicle (from order)</label>' +
        '<input id="mVehicle" readonly value="' + esc(vehicleForOrder(v.order_id)) + '" />' +
      "</div>" +
      '<div class="field">' +
        '<label for="mEmployee">Employee</label>' +
        '<select id="mEmployee" required>' + options(lookups.employees, function (e) { return e.id; }, employeeLabel, v.employee_id, "Select an employee…") + "</select>" +
      "</div>" +
      '<div class="field">' +
        '<label for="mLevel">Maintenance level</label>' +
        '<select id="mLevel" required>' + options(levels, function (l) { return l; }, function (l) { return l + " — " + levelName(l); }, v.maintenance_level) + "</select>" +
      "</div>" +
      '<div class="field">' +
        '<label for="mDate">Est. complete date</label>' +
        '<input type="date" id="mDate" required value="' + esc(v.est_complete_date) + '" />' +
      "</div>" +
      '<div class="field wide">' +
        '<label for="mReport">Report (markdown)</label>' +
        '<div class="md-tabs"><button type="button" class="on" data-tab="write">Write</button><button type="button" data-tab="preview">Preview</button></div>' +
        '<textarea id="mReport" required>' + esc(v.report_md) + "</textarea>" +
        '<div class="md-preview report" id="mPreview" hidden></div>' +
        '<div class="md-hint"># heading · **bold** · *italic* · `code` · - list · 1. list · --- rule</div>' +
      "</div>" +
    "</form>" +
    '<div class="detail-actions">' +
      '<button type="button" class="btn btn-primary" id="saveBtn">' + (mode === "new" ? "Create record" : "Save changes") + "</button>" +
      '<button type="button" class="btn btn-outline" id="cancelBtn">Cancel</button>' +
    "</div>";

  const form = document.getElementById("mhForm");
  form.addEventListener("input", function () { dirty = true; readForm(); });
  form.addEventListener("submit", function (e) { e.preventDefault(); save(); });
  document.getElementById("mOrder").addEventListener("change", function () {
    document.getElementById("mVehicle").value = vehicleForOrder(this.value);
  });
  form.querySelector(".md-tabs").addEventListener("click", function (e) {
    const tab = e.target.dataset.tab;
    if (!tab) return;
    form.querySelectorAll(".md-tabs button").forEach(function (b) { b.classList.toggle("on", b.dataset.tab === tab); });
    const preview = document.getElementById("mPreview");
    document.getElementById("mReport").hidden = tab === "preview";
    preview.hidden = tab !== "preview";
    if (tab === "preview") preview.innerHTML = renderMd(document.getElementById("mReport").value);
  });
  document.getElementById("saveBtn").addEventListener("click", save);
  document.getElementById("cancelBtn").addEventListener("click", cancelForm);
}

function readForm() {
  formValues.order_id = val("mOrder");
  formValues.employee_id = val("mEmployee");
  formValues.maintenance_level = val("mLevel");
  formValues.est_complete_date = val("mDate");
  formValues.report_md = document.getElementById("mReport").value;
}

function confirmDiscard() {
  if (mode === "view" || !dirty) return true;
  return confirm("Discard your unsaved changes?");
}

function cancelForm() {
  if (!confirmDiscard()) return;
  mode = "view";
  dirty = false;
  renderDetail();
}

// ===== Create / update / delete =====
async function save() {
  readForm();
  const v = formValues;
  if (!v.order_id) return showError("Pick the order this maintenance is for.");
  if (!v.employee_id) return showError("Pick the employee doing the maintenance.");
  if (!v.est_complete_date) return showError("Enter an estimated completion date.");
  if (!v.report_md.trim()) return showError("The report can't be empty.");
  showError("");

  const btn = document.getElementById("saveBtn");
  btn.disabled = true;
  btn.textContent = "Saving...";

  const payload = {
    order_id: Number(v.order_id),
    employee_id: Number(v.employee_id),
    maintenance_level: Number(v.maintenance_level),
    est_complete_date: v.est_complete_date,
    report_md: v.report_md,
  };

  try {
    let id;
    if (mode === "new") {
      id = (await api("MaintenanceHistory", "insert", payload)).id;
      showNotice("Created maintenance record #" + id + ".");
    } else {
      id = v.id;
      await api("MaintenanceHistory", "update", Object.assign({ id: id }, payload));
      showNotice("Saved maintenance record #" + id + ".");
    }
    mode = "view";
    dirty = false;
    await loadRows();
    select(Number(id));
  } catch (err) {
    console.error(err);
    showError("Couldn't save. " + err.message);
    btn.disabled = false;
    btn.textContent = mode === "new" ? "Create record" : "Save changes";
  }
}

async function remove(r) {
  if (!confirm("Delete maintenance record #" + r.id + " for vehicle #" + r.vehicle_id + "? This can't be undone.")) return;
  showError("");
  try {
    await api("MaintenanceHistory", "delete", { id: r.id });
    showNotice("Deleted maintenance record #" + r.id + ".");
    selectedId = null;
    await loadRows();
  } catch (err) {
    console.error(err);
    showError("Couldn't delete. " + err.message);
  }
}

// ===== Selection & loading =====
function select(id) {
  if (mode !== "view") {
    if (!confirmDiscard()) return;
    mode = "view";
    dirty = false;
  }
  selectedId = id;
  renderTable();
  renderDetail();
  const tr = document.querySelector('#results tr[data-id="' + id + '"]');
  if (tr) tr.scrollIntoView({ block: "nearest" });
}

async function loadRows() {
  const rows = await api("MaintenanceHistory", "select", {});
  allRows = prepare(rows);
  if (!allRows.some(function (r) { return r.id === selectedId; })) selectedId = null;
  renderTable();
  renderDetail();
}

function fillFilterDropdowns() {
  const fEmp = document.getElementById("fEmployee");
  const fLvl = document.getElementById("fLevel");
  const keepEmp = fEmp.value, keepLvl = fLvl.value;
  fEmp.innerHTML = options(lookups.employees, function (e) { return e.id; }, employeeLabel, keepEmp, "Any");
  fLvl.innerHTML = options(Object.keys(lookups.levels).map(Number).sort(), function (l) { return l; }, levelName, keepLvl, "Any");
}

async function load() {
  if (!confirmDiscard()) return;
  const btn = document.getElementById("reloadBtn");
  btn.disabled = true;
  btn.textContent = "Loading...";
  document.getElementById("results").innerHTML = '<tr><td colspan="7" class="empty">Loading maintenance history...</td></tr>';
  showError("");

  try {
    lookups = await api("MaintenanceHistory", "load", {});
    fillFilterDropdowns();
    mode = "view";
    dirty = false;
    await loadRows();
    openFromUrl();
  } catch (err) {
    console.error(err);
    allRows = [];
    document.getElementById("results").innerHTML = "";
    document.getElementById("resultCount").textContent = "";
    showError("Couldn't load maintenance history. " + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Reload";
  }
}

function clearFilters() {
  document.querySelectorAll(".filters input, .filters select").forEach(function (el) { el.value = ""; });
}

// ===== Events =====
["fText", "fVehicle", "fOrder", "fEmployee", "fLevel", "fStatus", "fFrom"].forEach(function (id) {
  document.getElementById(id).addEventListener("input", renderTable);
});

document.getElementById("clearBtn").addEventListener("click", function () {
  clearFilters();
  renderTable();
});
document.getElementById("reloadBtn").addEventListener("click", load);
document.getElementById("newBtn").addEventListener("click", startNew);

document.getElementById("results").addEventListener("click", function (e) {
  const tr = e.target.closest("tr[data-id]");
  if (tr) select(Number(tr.dataset.id));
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
  if (e.target.matches("input, select, textarea")) return;
  const trs = Array.from(document.querySelectorAll("#results tr[data-id]"));
  if (!trs.length) return;
  e.preventDefault();
  let pos = trs.findIndex(function (tr) { return Number(tr.dataset.id) === selectedId; });
  pos = e.key === "ArrowDown" ? Math.min(trs.length - 1, pos + 1) : Math.max(0, pos - 1);
  select(Number(trs[pos].dataset.id));
});

window.addEventListener("beforeunload", function (e) {
  if (mode !== "view" && dirty) e.preventDefault();
});

// Start filtered to one vehicle / order if the URL says so
(function applyUrlFilters() {
  const params = new URLSearchParams(location.search);
  if (params.get("vehicle_id")) document.getElementById("fVehicle").value = params.get("vehicle_id");
  if (params.get("order_id")) document.getElementById("fOrder").value = params.get("order_id");
})();

// ?id=5 opens that record, ?new=1 opens the new-record form (order preset from ?order_id).
// Only runs on the first load so Reload doesn't keep reopening it.
let urlHandled = false;
function openFromUrl() {
  if (urlHandled) return;
  urlHandled = true;
  const params = new URLSearchParams(location.search);
  if (params.get("new") === "1") startNew();
  else if (params.get("id")) select(Number(params.get("id")));
}

load();
