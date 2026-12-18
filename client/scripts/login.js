// Page script for validating and submitting the student login form.

// Display a top-level status or error message on the login card.
function showLoginBanner(message, type) {
  const alertBox = document.getElementById("loginAlert");
  alertBox.textContent = message;
  alertBox.className = type === "success" ? "alert alert-success" : "alert alert-error";
  alertBox.hidden = false;
}

// Show a helpful confirmation message if the user just registered or logged out.
function showQueryStatusBanner() {
  const params = new URLSearchParams(window.location.search);

  if (params.get("registered") === "1") {
    showLoginBanner("Account created! Please sign in with your email and password.", "success");
  } else if (params.get("loggedOut") === "1") {
    showLoginBanner("You have been signed out safely.", "success");
  } else if (params.get("oauthError")) {
    showLoginBanner(params.get("oauthError"), "error");
  }
}

// Validate login inputs and call POST /api/auth/login, redirecting to dashboard.html on success.
async function handleLoginSubmit(event) {
  event.preventDefault();

  const emailError = document.getElementById("loginEmailError");
  const passwordError = document.getElementById("loginPasswordError");
  const alertBox = document.getElementById("loginAlert");
  const submitButton = document.getElementById("loginSubmitButton");

  emailError.textContent = "";
  passwordError.textContent = "";
  alertBox.hidden = true;

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  let isValid = true;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    emailError.textContent = "Please enter a valid email address.";
    isValid = false;
  }

  if (!password) {
    passwordError.textContent = "Please enter your password.";
    isValid = false;
  }

  if (!isValid) {
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "Signing in...";

  try {
    await requestApi("/auth/login", {
      method: "POST",
      skipAuthRedirect: true,
      body: {
        email: email,
        password: password
      }
    });

    window.location.href = "dashboard.html";
  } catch (error) {
    if (error.status === 404) {
      showLoginBanner(
        "No account found on this email. Redirecting to Create Account...",
        "error"
      );
      window.setTimeout(function redirectToRegister() {
        window.location.href =
          "register.html?email=" + encodeURIComponent(email);
      }, 1500);
      return;
    }

    showLoginBanner(error.message || "Invalid email or password", "error");
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Sign In";
  }
}

// Initialize password toggle, query banners, and form submit handler on login.html.
function initializeLoginPage() {
  showQueryStatusBanner();
  bindPasswordToggle(
    document.getElementById("loginPassword"),
    document.getElementById("toggleLoginPasswordButton")
  );

  bindLinkedInAuthButton(
    document.getElementById("linkedinLoginButton"),
    showLoginBanner
  );
  bindAuthRollingTransition("toLogin", "auth-roll-in-up", "switchToRegisterLink", "toRegister");

  const form = document.getElementById("loginForm");
  form.addEventListener("submit", handleLoginSubmit);
}

document.addEventListener("DOMContentLoaded", initializeLoginPage);
