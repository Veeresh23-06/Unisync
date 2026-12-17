// Client-side authentication and safe DOM helper functions shared across UniSync pages.

// Verify the user has an active session via /api/auth/me; redirects to login.html if not signed in.
async function requireAuthenticatedUser() {
  const data = await requestApi("/auth/me");
  return data.user;
}

// Sign out by clearing the server httpOnly cookie and returning to login.html.
async function logoutCurrentUser() {
  try {
    await requestApi("/auth/logout", {
      method: "POST",
      skipAuthRedirect: true
    });
  } catch (error) {
    // Redirect to login even if the session was already expired.
  }

  window.location.href = "login.html?loggedOut=1";
}

// Build 1 or 2 uppercase initials from a student's full name for avatar circles.
function getInitials(fullName) {
  if (!fullName || typeof fullName !== "string") {
    return "US";
  }

  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// Validate that an external URL uses http or https before assigning it to an anchor href.
function getSafeHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") {
    return null;
  }

  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
    return null;
  } catch (error) {
    return null;
  }
}

// Toggle password visibility on an input field and update the button's aria-label.
function bindPasswordToggle(inputElement, toggleButton) {
  if (!inputElement || !toggleButton) {
    return;
  }

  toggleButton.addEventListener("click", function onToggleClick() {
    const isHidden = inputElement.type === "password";
    inputElement.type = isHidden ? "text" : "password";
    toggleButton.textContent = isHidden ? "Hide" : "Show";
    toggleButton.setAttribute(
      "aria-label",
      isHidden ? "Hide password" : "Show password"
    );
  });
}

// Show a temporary toast notification at the bottom-right corner of the screen.
function showToast(message, variant = "info") {
  let container = document.getElementById("toastContainer");

  if (!container) {
    container = document.createElement("div");
    container.id = "toastContainer";
    container.className = "toast-container";
    container.setAttribute("aria-live", "polite");
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = "toast";

  if (variant === "success") {
    toast.classList.add("toast-success");
  } else if (variant === "error") {
    toast.classList.add("toast-error");
  }

  toast.textContent = message;
  container.appendChild(toast);

  window.setTimeout(function removeToast() {
    toast.remove();
  }, 3500);
}

// Create a small LinkedIn badge DOM element indicating verified or linked LinkedIn presence.
function createLinkedInBadge(isVerified) {
  const badge = document.createElement("span");
  badge.className = "badge-linkedin";
  badge.title = isVerified
    ? "Signed in with LinkedIn"
    : "LinkedIn profile linked";

  const icon = document.createElement("span");
  icon.style.fontWeight = "800";
  icon.textContent = "in";

  const label = document.createElement("span");
  label.textContent = isVerified ? "LinkedIn Verified" : "LinkedIn";

  badge.appendChild(icon);
  badge.appendChild(label);
  return badge;
}

// Wire up a "Continue with LinkedIn" button to start LinkedIn OAuth or show a setup message.
function bindLinkedInAuthButton(button, showBannerFn) {
  if (!button) {
    return;
  }

  button.addEventListener("click", async function onLinkedInClick() {
    button.disabled = true;

    try {
      const status = await requestApi("/auth/linkedin/status", {
        skipAuthRedirect: true
      });

      if (!status || !status.configured) {
        if (typeof showBannerFn === "function") {
          showBannerFn(
            "LinkedIn Sign-In requires LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET in server/.env. You can still sign in with email and password or add your LinkedIn URL in your profile.",
            "error"
          );
        }
        button.disabled = false;
        return;
      }

      window.location.href = API_BASE_URL + "/auth/linkedin";
    } catch (error) {
      if (typeof showBannerFn === "function") {
        showBannerFn(error.message || "Could not start LinkedIn sign-in.", "error");
      }
      button.disabled = false;
    }
  });
}
