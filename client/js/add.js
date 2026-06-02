window.addEventListener("load", () => {
  document.getElementById("saveBtn").addEventListener("click", addVehicleHandler);
  document.getElementById("cancelBtn").addEventListener("click", goBack);
});

function isEmpty(value) {
  return !value || value.trim() === "";
}

function isValidCost(cost) {
  const num = Number(cost);
  return cost !== "" && !isNaN(num) && num >= 0;
}

async function addVehicleHandler() {

  const owner = document.getElementById("owner").value;
  const model = document.getElementById("model").value;
  const plate = document.getElementById("plate").value;
  const problem = document.getElementById("problem").value;
  const status = document.getElementById("status").value;
  const cost = document.getElementById("cost").value;
  const notes = document.getElementById("notes").value;

  if (isEmpty(owner)) return alert("Owner is required");
  if (isEmpty(model)) return alert("Model is required");
  if (isEmpty(plate)) return alert("Plate is required");
  if (isEmpty(problem)) return alert("Problem is required");

  if (!isValidCost(cost)) {
    return alert("Cost must be a number >= 0");
  }

  const vehicle = {
    owner,
    model,
    plate,
    problem,
    status,
    cost: Number(cost),
    notes
  };

  try {
    await addVehicle(vehicle);
    window.location.href = "dashboard.html";

  } catch (err) {
    alert("Server error while adding vehicle");
    console.error(err);
  }
}

function goBack() {
  window.location.href = "dashboard.html";
}