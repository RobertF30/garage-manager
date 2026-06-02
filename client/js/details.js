document.addEventListener("DOMContentLoaded", async () => {
  const id = Number(sessionStorage.getItem("selectedVehicleId"));

  const content = document.getElementById("content");

  if (!id) {
    content.innerHTML = "No vehicle selected.";
    return;
  }

  const vehicle = await getVehicleById(id);

  if (!vehicle) {
    content.innerHTML = "Vehicle not found.";
    return;
  }

  // Render details
  content.innerHTML = `
    <h4>${vehicle.owner}</h4>
    <hr>
    <p><b>Model:</b> ${vehicle.model}</p>
    <p><b>Plate:</b> ${vehicle.plate}</p>
    <p><b>Problem:</b> ${vehicle.problem}</p>
    <p><b>Status:</b> ${vehicle.status}</p>
    <p><b>Cost:</b> ${vehicle.cost}</p>
    <p><b>Notes:</b> ${vehicle.notes || "-"}</p>
  `;

  // -----------------------
  // BUTTONS (MINIMAL FIX)
  // -----------------------

  const backBtn2 = document.getElementById("backBtn2");
  if (backBtn2) {
    backBtn2.addEventListener("click", () => {
      window.location.href = "dashboard.html";
    });
  }

  const editBtn = document.getElementById("editBtn");
  if (editBtn) {
    editBtn.addEventListener("click", () => {
      sessionStorage.setItem("editVehicleId", id);
      window.location.href = "edit.html";
    });
  }

  const deleteBtn = document.getElementById("deleteBtn");
  if (deleteBtn) {
    deleteBtn.addEventListener("click", async () => {
      if (confirm("Delete this repair job?")) {
        await deleteVehicle(id);
        window.location.href = "dashboard.html";
      }
    });
  }

  renderHistory(id);
});

function renderHistory(id) {
  const historyList = document.getElementById("historyList");

  const history = JSON.parse(sessionStorage.getItem(`history_${id}`)) || [];

  if (!historyList) return;

  historyList.innerHTML = "";

  if (history.length === 0) {
    historyList.innerHTML = `<li class="list-group-item">No history yet</li>`;
    return;
  }

  history.forEach(h => {
    historyList.innerHTML += `
      <li class="list-group-item">
        <div>${h.message}</div>
        <small class="text-muted">${h.time}</small>
      </li>
    `;
  });
}