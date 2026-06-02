window.addEventListener("load", async () => {
  setCookie("lastPage", "stats.html", 7);

  currentChartType = getCookie("chartType") || "bar";

  await renderChart();
  updateButtonText();
  adjustChartSize();
});

let currentChartType = "bar";
let chartInstance = null;

// --------------------
// NAVIGATION
// --------------------
document.getElementById("backBtn").addEventListener("click", () => {
  window.location.href = "dashboard.html";
});

// --------------------
// TOGGLE CHART TYPE
// --------------------
document.getElementById("toggleChartBtn").addEventListener("click", async () => {
  currentChartType = currentChartType === "bar" ? "pie" : "bar";

  setCookie("chartType", currentChartType, 30);

  await renderChart();
  updateButtonText();
  adjustChartSize();
});

// --------------------
// GET STATS FROM BACKEND
// --------------------
async function getStatusData() {
  const stats = await getStats(); // from data.js

  return {
    Pending: stats.Pending || 0,
    "In Service": stats["In Service"] || 0,
    Completed: stats.Completed || 0
  };
}

// --------------------
// RENDER CHART
// --------------------
async function renderChart() {
  const data = await getStatusData();

  const ctx = document.getElementById("chart").getContext("2d");

  if (chartInstance) {
    chartInstance.destroy();
  }

  chartInstance = new Chart(ctx, {
    type: currentChartType,
    data: {
      labels: ["Pending", "In Service", "Completed"],
      datasets: [{
        label: "Vehicles",
        data: [data.Pending, data["In Service"], data.Completed],
        backgroundColor: ["#E77814", "#FFA823", "#E7A811"],
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true
        }
      }
    }
  });
}

// --------------------
// BUTTON TEXT
// --------------------
function updateButtonText() {
  const btn = document.getElementById("toggleChartBtn");

  btn.textContent =
      currentChartType === "bar"
          ? "Switch to Pie Chart"
          : "Switch to Bar Chart";
}

// --------------------
// RESPONSIVE SIZE
// --------------------
function adjustChartSize() {
  const container = document.getElementById("chart").parentElement;

  if (currentChartType === "pie") {
    container.style.maxWidth = "400px";
    container.style.margin = "0 auto";
  } else {
    container.style.maxWidth = "100%";
  }
}