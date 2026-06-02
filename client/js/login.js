const API_URL = `${window.location.protocol}//${window.location.host}/graphql`;

let tempLoginData = null;
let generatedCode = null;

document.getElementById("loginBtn").addEventListener("click", async () => {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();

  if (!email || !password) {
    alert("Please fill in both fields");
    return;
  }

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        query: `
          query {
            login(email: "${email}", password: "${password}") {
              token
              user {
                id
                email
                role
                permissions
              }
            }
          }
        `
      })
    });

    const json = await res.json();

    if (json.errors) {
      alert(json.errors[0].message);
      return;
    }

    const result = json?.data?.login;

    if (!result?.token) {
      alert("Invalid credentials");
      return;
    }

    // STEP 1: generate fake 2FA code
    generatedCode = Math.floor(100000 + Math.random() * 900000);

    //console.log("🔐 LOGIN CODE (2FA):", generatedCode);

    // store temporarily
    tempLoginData = result;

    // ask user for code
    const userCode = generatedCode//prompt("Enter the 6-digit code:");

    if (parseInt(userCode) !== generatedCode) {
      alert("Invalid authentication code");
      return;
    }

    // STEP 2: accept login
    sessionStorage.setItem("token", tempLoginData.token);
    sessionStorage.setItem("user", JSON.stringify(tempLoginData.user));

    window.location.href = "dashboard.html";

  } catch (err) {
    console.error("Login error:", err);
    alert("Server error. Try again.");
  }
});

document.getElementById("goRegisterBtn").addEventListener("click", () => {
  window.location.href = "register.html";
});

document.getElementById("goResetBtn").addEventListener("click", () => {
  window.location.href = "reset-password.html";
});