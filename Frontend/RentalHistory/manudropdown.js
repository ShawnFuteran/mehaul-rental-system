// ===== manudropdown.js — Polished Top-Left Navigation Menu =====
function initTopLeftMenu() {
  if (document.getElementById("topLeftMenu")) return;

  const user = JSON.parse(sessionStorage.getItem("user") || "null");
  const isEmployee = Boolean(user && user.is_employee);
  const userName = user ? `${user.first_name || ""} ${user.last_name || ""}`.trim() : "Guest Customer";
  const userRole = isEmployee ? "Staff Account" : "Customer Account";

    const menuLinks = [
    { label: "Browse Vehicles", sub: "Cars, vans, trucks & trailers", href: "../BrowseVehicles/BrowseVehicles.html", icon: "🚚" },
    { label: "My Rental History", sub: "Active bookings & receipts", href: "../RentalHistory/RentalHistory.html", icon: "🧾" },
    { label: "Account Settings", sub: "Name, email & password", href: "../AccountSettings/AccountSettings.html", icon: "⚙️" }
  ];

  // Customers-only link
  if (!isEmployee) {
    menuLinks.push({
      label: "Vehicle Order History",
      sub: "Purchased vehicles & invoices",
      href: "../VehicleOrderHistory/VehicleOrderHistory.html",
      icon: "🔑"
    });
  }

  const style = document.createElement("style");
  style.textContent = `
    .top-left-menu { position: fixed; top: 18px; left: 20px; z-index: 9999; font-family: system-ui, -apple-system, sans-serif; }
    .hamburger-btn { display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 14px; background: #fff; border: 1.5px solid #111827; border-radius: 10px; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
    .hamburger-lines { display: flex; flex-direction: column; justify-content: center; gap: 4px; }
    .hamburger-lines span { display: block; width: 17px; height: 2.2px; background: #111827; border-radius: 2px; }
    .hamburger-label { font-size: 13.5px; font-weight: 700; color: #111827; }
    .hamburger-btn:hover { background: #f3f4f6; }
    .dropdown-menu { position: absolute; top: 48px; left: 0; width: 270px; background: #fff; border: 1.5px solid #111827; border-radius: 14px; box-shadow: 0 16px 32px rgba(0,0,0,0.14); display: flex; flex-direction: column; overflow: hidden; }
    .dropdown-menu[hidden] { display: none; }
    .dropdown-profile { padding: 14px 16px; background: #f8fafc; border-bottom: 1px solid #e5e7eb; }
    .dropdown-brand { font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #1d4ed8; margin-bottom: 4px; }
    .dropdown-user { font-size: 14.5px; font-weight: 700; color: #111827; }
    .dropdown-role { font-size: 12px; color: #6b7280; }
    .dropdown-list { padding: 6px; display: flex; flex-direction: column; gap: 2px; }
    .dropdown-item { display: flex; align-items: center; gap: 12px; padding: 10px 12px; text-decoration: none; color: #111827; border-radius: 10px; }
    .dropdown-item:hover { background: #f3f4f6; }
    .dropdown-item.active-link { background: #eff6ff; }
    .dropdown-item.active-link .item-title { color: #1d4ed8; }
    .item-icon { width: 34px; height: 34px; border-radius: 8px; background: #fff; border: 1px solid #e5e7eb; display: flex; align-items: center; justify-content: center; font-size: 17px; flex-shrink: 0; }
    .item-text { display: flex; flex-direction: column; }
    .item-title { font-size: 14px; font-weight: 700; color: #111827; }
    .item-sub { font-size: 11.5px; color: #6b7280; }
  `;
  document.head.appendChild(style);

  const currentPath = window.location.pathname;

  const wrapper = document.createElement("div");
  wrapper.id = "topLeftMenu";
  wrapper.className = "top-left-menu";
  wrapper.innerHTML = `
    <button id="menuBtn" class="hamburger-btn" aria-label="Open menu">
      <div class="hamburger-lines">
        <span></span><span></span><span></span>
      </div>
      <span class="hamburger-label">Menu</span>
    </button>
    <nav id="dropdownMenu" class="dropdown-menu" hidden>
      <div class="dropdown-profile">
        <div class="dropdown-brand">MeHaul Rentals</div>
        <div class="dropdown-user">${userName}</div>
        <div class="dropdown-role">${userRole}</div>
      </div>
      <div class="dropdown-list">
        ${menuLinks.map(item => {
          const isCurrent = currentPath.includes(item.href.replace("..", ""));
          return `<a href="${item.href}" class="dropdown-item ${isCurrent ? "active-link" : ""}">
            <div class="item-icon">${item.icon}</div>
            <div class="item-text">
              <span class="item-title">${item.label}</span>
              <span class="item-sub">${item.sub}</span>
            </div>
          </a>`;
        }).join("")}
      </div>
    </nav>
  `;
  document.body.prepend(wrapper);

  const menuBtn = document.getElementById("menuBtn");
  const dropdownMenu = document.getElementById("dropdownMenu");

  menuBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    dropdownMenu.hidden = !dropdownMenu.hidden;
  });

  document.addEventListener("click", () => {
    dropdownMenu.hidden = true;
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initTopLeftMenu);
} else {
  initTopLeftMenu();
}
