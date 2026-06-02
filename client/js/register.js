const API_URL = `${window.location.protocol}//${window.location.host}/graphql`;

document.getElementById("registerBtn").addEventListener("click", async () => {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();
  const confirmPassword = document.getElementById("confirmPassword").value.trim();

  if (!email) return alert("Email is required");
  if (!email.includes("@")) return alert("Invalid email");

  if (!password) return alert("Password is required");
  if (password.length < 6) return alert("Password must be at least 6 characters");

  if (password !== confirmPassword) return alert("Passwords do not match");

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        query: `
          mutation {
            register(email: "${email}", password: "${password}") {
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

    console.log("REGISTER RESPONSE:", json);

    if (json.errors) {
      alert(json.errors[0].message);
      return;
    }

    const result = json?.data?.register;

    if (!result?.token) {
      alert("Register failed");
      return;
    }

    sessionStorage.setItem("token", result.token);
    sessionStorage.setItem("user", JSON.stringify(result.user));

    window.location.href = "login.html";

  } catch (err) {
    console.error("Register error:", err);
    alert("Server error");
  }
});

document.getElementById("goLoginBtn").addEventListener("click", () => {
  window.location.href = "login.html";
});