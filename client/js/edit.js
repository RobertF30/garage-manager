document.addEventListener("DOMContentLoaded", async () => {
  const id = Number(sessionStorage.getItem("editVehicleId"));

  const vehicle = await getVehicleById(id);

  if (!vehicle) return;

  document.getElementById("owner").value = vehicle.owner;
  document.getElementById("model").value = vehicle.model;
  document.getElementById("plate").value = vehicle.plate;
  document.getElementById("problem").value = vehicle.problem;
  document.getElementById("status").value = vehicle.status;
  document.getElementById("cost").value = vehicle.cost;
  document.getElementById("notes").value = vehicle.notes;

  document.getElementById("saveBtn").addEventListener("click", async () => {
    const updated = {
      id,
      owner: document.getElementById("owner").value,
      model: document.getElementById("model").value,
      plate: document.getElementById("plate").value,
      problem: document.getElementById("problem").value,
      status: document.getElementById("status").value,
      cost: document.getElementById("cost").value,
      notes: document.getElementById("notes").value
    };

    await updateVehicle(updated);
    addHistory(id, `Updated vehicle. Status: ${updated.status}`);
    window.location.href = "dashboard.html";
  });

  document.getElementById("cancelBtn").addEventListener("click", () => {
    window.location.href = "dashboard.html";
  });
});

function addHistory(vehicleId, message) {
  const key = `history_${vehicleId}`;

  const history = JSON.parse(sessionStorage.getItem(key)) || [];

  history.push({
    message,
    time: new Date().toLocaleString()
  });

  sessionStorage.setItem(key, JSON.stringify(history));
}