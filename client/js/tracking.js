function trackVisits() {
    let visits = getCookie("visits");

    visits = visits ? parseInt(visits) + 1 : 1;

    setCookie("visits", visits, 30);
}

function trackPage() {
    setCookie("lastPage", window.location.pathname, 7);
}