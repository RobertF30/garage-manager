const INACTIVITY_LIMIT = 15 * 60 * 1000;
let lastActivity = Date.now();

function resetTimer() {
    lastActivity = Date.now();
}

["mousemove", "keydown", "click", "scroll", "touchstart"].forEach(event => {
    document.addEventListener(event, resetTimer);
});

setInterval(() => {
    if (Date.now() - lastActivity > INACTIVITY_LIMIT) {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");

        window.location.href = "login.html";
    }
}, 30000);