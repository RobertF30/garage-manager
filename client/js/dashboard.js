let currentPage = 1;
const pageSize = 10;
let totalItems = 0;

// ======================
// FIXED AUTH (SESSION STORAGE FOR MULTI-USERS)
// ======================
const token = sessionStorage.getItem("token");
const userRaw = sessionStorage.getItem("user");
const user = userRaw ? JSON.parse(userRaw) : null;

// redirect if not logged in
if (!token) {
  window.location.href = "login.html";
}

// ======================
// FIXED BASE URL
// ======================
const BASE_URL = `${window.location.protocol}//${window.location.host}`;
const WS_URL = `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}/ws`;

window.addEventListener("load", () => {
  trackVisits();
  trackPage();
  render();
  setupGeneratorControls();
  connectWS();
});

// ----------------------
// WEBSOCKET (FIXED wss)
// ----------------------
let ws;

function connectWS() {
  ws = new WebSocket(WS_URL);

  ws.onopen = () => {
    console.log("WebSocket connected");
  };

  ws.onmessage = () => {
    resetVehiclesCache?.();
    currentPage = 1;
    render();
  };

  ws.onclose = () => {
    console.log("WebSocket disconnected. Reconnecting...");
    setTimeout(connectWS, 1000);
  };

  ws.onerror = (err) => {
    console.error("WebSocket error:", err);
  };
}

// ----------------------
// GRAPHQL HELPER (FIXED AUTH)
// ----------------------
async function graphqlRequest(query) {
  const res = await fetch(`${BASE_URL}/graphql`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + token
    },
    body: JSON.stringify({ query })
  });

  return await res.json();
}

// ----------------------
// VEHICLES
// ----------------------
async function getVehicles(page, size) {
  const json = await graphqlRequest(`
    query {
      vehicles(page: ${page}, size: ${size}) {
        total
        page
        size
        data {
          id
          owner
          plate
          model
          status
          cost
        }
      }
    }
  `);

  if (!json?.data?.vehicles) {
    console.error("Invalid response:", json);
    return { total: 0, data: [] };
  }

  return json.data.vehicles;
}

// ----------------------
// RENDER TABLE
// ----------------------
async function render() {
  const tbody = document.getElementById("tableBody");
  tbody.innerHTML = "";

  const response = await getVehicles(currentPage, pageSize);

  const vehicles = response.data || [];
  totalItems = response.total || 0;

  vehicles.forEach(v => {
    tbody.innerHTML += `
      <tr>
        <td>${v.owner}</td>
        <td>${v.plate}</td>
        <td>${v.model}</td>
        <td>${v.status}</td>
        <td>
          <button id="view_act" class="btn btn-info btn-sm" onclick="view(${v.id})">View</button>
          <button id="edit_act" class="btn btn-warning btn-sm" onclick="edit(${v.id})">Edit</button>

          ${
        user?.permissions?.includes("DELETE") || user?.role === "admin"
            ? `<button id="delete_act" class="btn btn-danger btn-sm" onclick="remove(${v.id})">Delete</button>`
            : ""
    }
        </td>
      </tr>
    `;
  });

  renderPagination();
}

// ----------------------
// PAGINATION
// ----------------------
function renderPagination() {
  const container = document.getElementById("pagination");
  const totalPages = Math.ceil(totalItems / pageSize);

  container.innerHTML = `
    <button class="btn btn-secondary" onclick="prevPage()" ${currentPage === 1 ? "disabled" : ""}>Prev</button>
    <span>Page ${currentPage} / ${totalPages || 1}</span>
    <button class="btn btn-secondary" onclick="nextPage()" ${currentPage >= totalPages ? "disabled" : ""}>Next</button>
  `;
}

function nextPage() {
  currentPage++;
  render();
}

function prevPage() {
  if (currentPage > 1) {
    currentPage--;
    render();
  }
}

// ----------------------
// GENERATOR CONTROLS (FIXED AUTH)
// ----------------------
function setupGeneratorControls() {
  const startBtn = document.getElementById("startGenBtn");
  const stopBtn = document.getElementById("stopGenBtn");

  startBtn?.addEventListener("click", async () => {
    await graphqlRequest(`
      mutation {
        startGenerator
      }
    `);
  });

  stopBtn?.addEventListener("click", async () => {
    await graphqlRequest(`
      mutation {
        stopGenerator
      }
    `);
  });
}

// ----------------------
// NAV
// ----------------------
document.getElementById("goAddBtn")?.addEventListener("click", () => {
  window.location.href = "add.html";
});

document.getElementById("goStatsBtn")?.addEventListener("click", () => {
  window.location.href = "stats.html";
});

document.getElementById("goChatBtn")?.addEventListener("click", () => {
  window.location.href = "chat.html";
});

// ----------------------
// ACTIONS
// ----------------------
function view(id) {
  sessionStorage.setItem("selectedVehicleId", id);
  window.location.href = "details.html";
}

function edit(id) {
  sessionStorage.setItem("editVehicleId", id);
  window.location.href = "edit.html";
}

async function remove(id) {
  if (confirm("Delete this vehicle?")) {
    await graphqlRequest(`
      mutation {
        deleteVehicle(id: ${id})
      }
    `);
    render();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  if (user && user.role !== "admin") {
    document.getElementById("adminControls").hidden = true;
  }
});

function viewSuspicious() {
  window.location.href = "admin.html";
}

// expose functions for HTML onclick
window.view = view;
window.edit = edit;
window.remove = remove;
window.nextPage = nextPage;
window.prevPage = prevPage;
window.viewSuspicious = viewSuspicious;