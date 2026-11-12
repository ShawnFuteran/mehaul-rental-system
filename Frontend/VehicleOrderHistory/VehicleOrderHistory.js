// ===== VehicleOrderHistory screen (Customers Only) =====
let allOrders = [];
let inProgressOrders = [];
let deliveredOrders = [];

function getDateStr(raw) {
  return raw ? String(raw).slice(0, 10) : "";
}

function niceDate(raw) {
  const s = getDateStr(raw);
  if (!s) return "N/A";
  const d = new Date(s + "T00:00:00");
  return isNaN(d.getTime()) ? esc(s) : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function getIcon(name) {
  const n = String(name || "").toLowerCase();
  if (n.includes("trailer")) return { ico: "🚛", cat: "Commercial / Utility Trailer" };
  if (n.includes("truck") || n.includes("pickup")) return { ico: "🛻", cat: "Heavy-Duty / Pickup Truck" };
  if (n.includes("van")) return { ico: "🚐", cat: "Cargo / Commercial Van" };
  return { ico: "🚗", cat: "Passenger Vehicle" };
}

function addStyles() {
  if (document.getElementById("voStyle")) return;
  const s = document.createElement("style");
  s.id = "voStyle";
  s.textContent = `
    body { font-family: system-ui, sans-serif; background: #f8fafc; color: #111827; margin: 0; padding: 74px 24px 48px; }
    .container { max-width: 920px; margin: 0 auto; }
    h1 { font-size: 28px; font-weight: 800; margin: 0 0 6px; }
    .sub { font-size: 14px; color: #6b7280; margin: 0 0 20px; }
    .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 20px; }
    .stat { background: #fff; border: 1.5px solid #111827; border-radius: 12px; padding: 14px 18px; }
    .stat-lbl { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #6b7280; }
    .stat-val { font-size: 22px; font-weight: 800; margin-top: 4px; }
    .tabs { display: inline-flex; background: #e5e7eb; padding: 4px; border-radius: 10px; margin-bottom: 18px; gap: 4px; }
    .tab { padding: 8px 16px; border: none; border-radius: 8px; background: transparent; font-size: 14px; font-weight: 700; color: #4b5563; cursor: pointer; }
    .tab.active { background: #fff; color: #111827; box-shadow: 0 1px 3px rgba(0,0,0,0.12); }
    #rows { display: flex; flex-direction: column; gap: 14px; }
    .card { background: #fff; border: 1.5px solid #111827; border-radius: 14px; overflow: hidden; }
    .card-top { background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 9px 18px; display: flex; justify-content: space-between; font-size: 12.5px; color: #4b5563; font-weight: 600; }
    .card-body { padding: 18px; display: grid; grid-template-columns: 1.4fr 1.2fr 1fr; gap: 16px; align-items: center; }
    .veh { display: flex; gap: 12px; align-items: center; }
    .veh-ico { width: 48px; height: 48px; border-radius: 10px; background: #eff6ff; display: flex; align-items: center; justify-content: center; font-size: 24px; }
    .veh-cat { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #1d4ed8; }
    .veh-name { font-size: 17px; font-weight: 800; margin: 2px 0 4px; }
    .tag { display: inline-block; background: #f3f4f6; padding: 3px 8px; border-radius: 6px; font-size: 12px; font-weight: 600; color: #374151; margin-right: 4px; }
    .info { border-left: 1px solid #e5e7eb; padding-left: 16px; font-size: 13.5px; line-height: 1.6; }
    .right { text-align: right; display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
    .pill-on { background: #dcfce7; color: #166534; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; }
    .pill-wait { background: #fef3c7; color: #92400e; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; }
    .total { font-size: 19px; font-weight: 800; }
    .sub-price { font-size: 12px; color: #6b7280; }
    .empty { background: #fff; border: 1.5px dashed #d1d5db; border-radius: 12px; padding: 36px; text-align: center; color: #6b7280; }
  `;
  document.head.appendChild(s);
}

function orderHTML(o) {
  const m = getIcon(o.vehicle_name);
  const st = String(o.status || "Delivered");
  const isDone = st.toLowerCase().includes("deliver") || st.toLowerCase().includes("complet");
  const base = Number(o.purchase_price);
  const hasPrice = Number.isFinite(base) && base > 0;
  const total = hasPrice ? (base * 1.13).toFixed(2) : null;

  return `
    <div class="card">
      <div class="card-top"><span>Order #ORD-${esc(o.order_id)}</span><span>Purchased ${niceDate(o.order_date)} · Waterloo, ON</span></div>
      <div class="card-body">
        <div class="veh">
          <div class="veh-ico">${m.ico}</div>
          <div>
            <div class="veh-cat">${m.cat}</div>
            <div class="veh-name">${esc(o.vehicle_name)}</div>
            <span class="tag">Unit #${esc(o.vehicle_id)}</span>
            ${o.vehicle_size ? `<span class="tag">${esc(o.vehicle_size)}</span>` : ""}
            <span class="tag">Purchased</span>
          </div>
        </div>
        <div class="info">
          <div><strong>Pickup:</strong> Waterloo Dealership Lot</div>
          <div><strong>Title:</strong> Clean Title · 12-Mo Warranty</div>
        </div>
        <div class="right">
          <span class="${isDone ? "pill-on" : "pill-wait"}">${esc(st)}</span>
          ${hasPrice ? `<div class="total">$${total}</div><div class="sub-price">$${base.toFixed(2)} + 13% HST</div>` : ""}
        </div>
      </div>
    </div>`;
}

function showTab(which) {
  document.getElementById("tabAll").classList.toggle("active", which === "all");
  document.getElementById("tabProcessing").classList.toggle("active", which === "processing");
  document.getElementById("tabDelivered").classList.toggle("active", which === "delivered");
  const list = which === "processing" ? inProgressOrders : which === "delivered" ? deliveredOrders : allOrders;
  document.getElementById("rows").innerHTML = list.length
    ? list.map(orderHTML).join("")
    : `<p class="empty">No vehicle orders found in this category.</p>`;
}

async function init() {
  addStyles();
  const user = JSON.parse(sessionStorage.getItem("user") || "null");
  if (!user) return showError("Please log in to view your vehicle order history.");
  if (user.is_employee) return showError("Vehicle Order History is available for customer accounts only.");

  try {
    allOrders = await api("VehicleOrderHistory", "load", { user_id: user.id, is_employee: false }) || [];
    deliveredOrders = [];
    inProgressOrders = [];
    let totalSpent = 0;

    for (let i = 0; i < allOrders.length; i++) {
      const o = allOrders[i];
      const s = String(o.status || "Delivered").toLowerCase();
      if (s.includes("deliver") || s.includes("complet")) deliveredOrders.push(o);
      else inProgressOrders.push(o);
      const base = Number(o.purchase_price);
      if (Number.isFinite(base) && base > 0) totalSpent += base * 1.13;
    }

    document.getElementById("statsGrid").innerHTML = `
      <div class="stat"><div class="stat-lbl">Vehicles Purchased</div><div class="stat-val">${allOrders.length}</div></div>
      <div class="stat"><div class="stat-lbl">Active Orders</div><div class="stat-val">${inProgressOrders.length}</div></div>
      <div class="stat"><div class="stat-lbl">Total Order Value (Incl. HST)</div><div class="stat-val">$${totalSpent.toFixed(2)}</div></div>`;

    document.getElementById("tabAll").textContent = `All Orders (${allOrders.length})`;
    document.getElementById("tabProcessing").textContent = `In Progress (${inProgressOrders.length})`;
    document.getElementById("tabDelivered").textContent = `Delivered (${deliveredOrders.length})`;
    document.getElementById("content").hidden = false;

    showTab("all");
    document.getElementById("tabAll").onclick = () => showTab("all");
    document.getElementById("tabProcessing").onclick = () => showTab("processing");
    document.getElementById("tabDelivered").onclick = () => showTab("delivered");
  } catch (err) {
    console.error(err);
    showError("Couldn't load vehicle order history. Please try again.");
  }
}

init();

if (!document.getElementById("menuScript")) {
  const s = document.createElement("script");
  s.id = "menuScript";
  s.src = "../RentalHistory/manudropdown.js";
  document.head.appendChild(s);
}
