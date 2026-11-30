// ===== ViewVehicle screen =====
// Backend: Backend/demo/src/main/java/com/mehaul/demo/screens/ViewVehicle.java
// Shared helpers (api, esc, showError, todayString, modal) come from ../common/app.js

async function init() {
  const params = new URLSearchParams(window.location.search);
  const typeId = params.get("type_id");            // "4"  (always a string)

  try {
    const rows = await api("ViewVehicle", "load", { id: typeId });
    const data = rows[0];

    const total = Number(data.price) + Number(data.service_fee) + Number(data.maintenance_fee);
    const photoSrc = "../Assets/" + encodeURIComponent(typeId) + ".png";

    document.getElementById("vehicleName").textContent = data.name;
    document.getElementById("photo").innerHTML = `<img src="${esc(photoSrc)}" alt="Vehicle photo">`;
    document.getElementById("detailType").textContent = data.name;
    document.getElementById("detailSize").textContent = data.size;
    document.getElementById("detailCapacity").textContent = data.capacity;
    document.getElementById("detailRequirements").textContent = data.requirements;
    document.getElementById("costBase").textContent = "$" + Number(data.price).toFixed(2);
    document.getElementById("costService").textContent = "$" + Number(data.service_fee).toFixed(2);
    document.getElementById("costMaintenance").textContent = "$" + Number(data.maintenance_fee).toFixed(2);
    document.getElementById("costTotal").textContent = "$" + total.toFixed(2);

    console.log(total.toFixed(2));

  } catch (err) {
    console.error(err);
  }
}

async function cancel() {
  window.location.href = "../BrowseVehicles/BrowseVehicles.html";
}

async function reserve() {
  const params = new URLSearchParams(window.location.search);
  const typeId = params.get("type_id");

  const user = JSON.parse(sessionStorage.getItem("user"));

  const pickup_date = document.getElementById("pickup").value;
  const return_date = document.getElementById("return").value;
  const reason = document.getElementById("reason").value;

  if (!pickup_date) { return showError("Please choose a pickup date."); }
  if (pickup_date < todayString()) { return showError("Pickup date can't be in the past."); }

  if (!user) { return showError("Could not find logged in user id."); }

  if (!return_date) { return showError("Please choose a return date."); }
  if (return_date < todayString()) { return showError("Return date can't be in the past."); }
  if (return_date < pickup_date) { return showError("Return date can't be before the Pickup Date."); }

  if (!reason) { return showError("Please choose a reason for reserving"); }

  try {
    const result = await api("ViewVehicle", "insert", {
      type_id: typeId,
      user_id: user.id,
      pickup_date: pickup_date,
      return_date: return_date,
      reason: reason
    });

    if(result.id === -1){
      showError("No vehicles of this type are available");
    } else {
      showError("");
      showReserved(result.id, result.email);
    }
  } catch (err) {
    console.error(err);
    showError(err.message);   // e.g. "ViewVehicle.insert: No vehicles of this type are available"
  }
}

function showReserved(id, email){
  document.getElementById("reservedText").textContent = "Reservation #" + id + " is confirmed. A confirmation email will be sent to " + (email || "your email") + " shortly.";
  document.getElementById("reservedModal").classList.add("open");
  document.getElementById("confirmBtn").disabled = true;
}

document.getElementById("reservedClose").addEventListener("click", cancel);

// ===== Start =====
const startDate = new URLSearchParams(window.location.search).get("date") || todayString();
document.getElementById("pickup").value = startDate;   // greys out past dates in the picker
document.getElementById("pickup").value = todayString();   // default to today

document.getElementById("return").value = startDate;   // greys out past dates in the picker
document.getElementById("return").value = todayString();   // default to today

document.getElementById("cancelBtn").addEventListener("click", cancel);
document.getElementById("confirmBtn").addEventListener("click", reserve);
init()
