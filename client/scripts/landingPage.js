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
    dashboardLink.textContent = "Go to My Profile";
    actionsContainer.appendChild(dashboardLink);
  } catch (error) {
    // Visitor is not signed in; keep Login and Sign Up buttons visible.
  }
}

// Animate sections and cards smoothly into view as the visitor scrolls.
function initializeLandingRevealAnimations() {
  const revealTargets = document.querySelectorAll(".q-reveal");
  if (revealTargets.length === 0) {
    return;
  }

  if (!("IntersectionObserver" in window)) {
    for (const el of revealTargets) {
      el.classList.add("is-visible");
    }
    return;
  }

  const observer = new IntersectionObserver(
    function onIntersect(entries) {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12 }
  );

  for (const el of revealTargets) {
    observer.observe(el);
  }
}

document.addEventListener("DOMContentLoaded", function onLandingReady() {
  checkExistingSessionForNavbar();
  initializeLandingRevealAnimations();

  document.addEventListener("click", function onLandingNavClick(event) {
    const link = event.target.closest("a[href]");
    if (!link || link.target === "_blank" || event.metaKey || event.ctrlKey) {
      return;
    }
    const href = link.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("http") || href.startsWith("/api/")) {
      return;
    }
    event.preventDefault();
    document.body.classList.add("is-page-leaving");
    window.setTimeout(function go() {
      window.location.href = href;
    }, 180);
  });
});
