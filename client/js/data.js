window.API_URL = `${window.location.protocol}//${window.location.host}/graphql`;

let vehiclesCache = {};
let isOnline = true;
let offlineQueue = [];

// ======================
// USER HELPERS
// ======================
function getCurrentUser() {
  try {
    return JSON.parse(sessionStorage.getItem("user"));
  } catch {
    return null;
  }
}

// ======================
// GET TOKEN (IMPORTANT FIX)
// ======================
function getToken() {
  return sessionStorage.getItem("token");
}

// ======================
// GRAPHQL REQUEST (FIXED AUTH)
// ======================
async function graphqlRequest(query, variables = {}) {
  const token = getToken();

  const headers = {
    "Content-Type": "application/json"
  };

  // 🔥 FIX: backend expects Authorization, NOT user header
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(window.API_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({
      query,
      variables
    })
  });

  const json = await res.json();

  if (json.errors) {
    throw new Error(json.errors.map(e => e.message).join(", "));
  }

  return json.data;
}

// ======================
// CACHE HELPERS
// ======================
function getAllCachedVehicles() {
  return Object.values(vehiclesCache).flatMap(p => p.data || []);
}

function rebuildCacheFromList(list, pageSize) {
  vehiclesCache = {};

  for (let i = 0; i < list.length; i += pageSize) {
    const page = Math.floor(i / pageSize) + 1;

    vehiclesCache[page] = {
      total: list.length,
      page,
      size: pageSize,
      data: list.slice(i, i + pageSize)
    };
  }
}

window.setOnline = (value) => {
  isOnline = value;
  if (isOnline) syncOfflineQueue();
};

// ======================
// GET VEHICLES
// ======================
async function getVehicles(page = 1, size = 9) {
  if (!isOnline) {
    if (vehiclesCache[page]) return vehiclesCache[page];

    return {
      total: getAllCachedVehicles().length,
      page,
      size,
      data: []
    };
  }

  if (vehiclesCache[page]) return vehiclesCache[page];

  const query = `
    query($page: Int, $size: Int) {
      vehicles(page: $page, size: $size) {
        total
        page
        size
        data {
          id owner model plate problem status cost
        }
      }
    }
  `;

  const data = await graphqlRequest(query, { page, size });

  vehiclesCache[page] = data.vehicles;
  return data.vehicles;
}

// ======================
// GET ONE
// ======================
async function getVehicleById(id) {
  if (!isOnline) {
    return getAllCachedVehicles().find(v => v.id === id);
  }

  const query = `
    query($id: Int!) {
      vehicle(id: $id) {
        id owner model plate problem status cost
      }
    }
  `;

  try {
    const data = await graphqlRequest(query, { id });
    return data.vehicle;
  } catch (err) {
    console.error("getVehicleById error:", err.message);
    return null;
  }
}

// ======================
// CREATE
// ======================
async function addVehicle(vehicle) {
  if (!isOnline) {
    const fakeId = Date.now();

    let all = getAllCachedVehicles();
    all.unshift({ ...vehicle, id: fakeId });

    rebuildCacheFromList(all, 10);
    offlineQueue.push({ type: "CREATE", data: vehicle });

    return;
  }

  const query = `
    mutation($input: VehicleInput) {
      addVehicle(input: $input) {
        id owner model plate problem status cost
      }
    }
  `;

  const data = await graphqlRequest(query, {
    input: {
      owner: vehicle.owner,
      model: vehicle.model,
      plate: vehicle.plate,
      problem: vehicle.problem,
      status: vehicle.status,
      cost: Number(vehicle.cost)
    }
  });

  resetVehiclesCache();

  return data.addVehicle;
}

// ======================
// UPDATE
// ======================
async function updateVehicle(vehicle) {
  if (!isOnline) {
    let all = getAllCachedVehicles();

    all = all.map(v => (v.id === vehicle.id ? { ...vehicle } : v));

    rebuildCacheFromList(all, 10);
    offlineQueue.push({ type: "UPDATE", data: vehicle });

    return;
  }

  const query = `
    mutation($id: Int!, $input: VehicleInput) {
      updateVehicle(id: $id, input: $input) {
        id owner model plate problem status cost
      }
    }
  `;

  const data = await graphqlRequest(query, {
    id: Number(vehicle.id),
    input: {
      owner: vehicle.owner,
      model: vehicle.model,
      plate: vehicle.plate,
      problem: vehicle.problem,
      status: vehicle.status,
      cost: Number(vehicle.cost)
    }
  });

  resetVehiclesCache();

  return data.updateVehicle;
}

// ======================
// DELETE
// ======================
async function deleteVehicle(id) {
  if (!isOnline) {
    Object.keys(vehiclesCache).forEach(page => {
      vehiclesCache[page].data =
          vehiclesCache[page].data.filter(v => v.id !== id);
      vehiclesCache[page].total--;
    });

    offlineQueue.push({ type: "DELETE", id });
    return;
  }

  const query = `
    mutation($id: Int!) {
      deleteVehicle(id: $id)
    }
  `;

  await graphqlRequest(query, { id: Number(id) });

  resetVehiclesCache();
}

// ======================
// SYNC OFFLINE
// ======================
async function syncOfflineQueue() {
  for (const op of offlineQueue) {
    if (op.type === "CREATE") await addVehicle(op.data);
    if (op.type === "UPDATE") await updateVehicle(op.data);
    if (op.type === "DELETE") await deleteVehicle(op.id);
  }

  offlineQueue = [];
  resetVehiclesCache();
}

window.syncOfflineQueue = syncOfflineQueue;

// ======================
// CACHE RESET
// ======================
function resetVehiclesCache() {
  vehiclesCache = {};
}

window.resetVehiclesCache = resetVehiclesCache;

// ======================
// STATS
// ======================
async function getStats() {
  const query = `
    query {
      stats {
        Pending
        InService
        Completed
      }
    }
  `;

  const data = await graphqlRequest(query);

  return {
    Pending: data.stats.Pending,
    "In Service": data.stats.InService,
    Completed: data.stats.Completed
  };
}