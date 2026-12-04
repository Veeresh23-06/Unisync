// Page script for the public UniSync landing page.

// Check if the visitor is already signed in and offer a direct Dashboard link in the navbar.
async function checkExistingSessionForNavbar() {
  try {
    const data = await requestApi("/auth/me", { skipAuthRedirect: true });
    if (!data || !data.user) {
      return;
    }

    const actionsContainer = document.getElementById("landingNavActions");
    if (!actionsContainer) {
      return;
    }

    actionsContainer.replaceChildren();
    const dashboardLink = document.createElement("a");
    dashboardLink.href = "dashboard.html";
    dashboardLink.className = "button button-primary button-sm";
    dashboardLink.textContent = "Go to Dashboard";
    actionsContainer.appendChild(dashboardLink);
  } catch (error) {
    // Visitor is not signed in; keep Login and Sign Up buttons visible.
  }
}

document.addEventListener("DOMContentLoaded", checkExistingSessionForNavbar);
