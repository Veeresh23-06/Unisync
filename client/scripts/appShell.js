// Reusable private app shell (navy sidebar, top bar, mobile navigation, and unread badge).

// Build one sidebar navigation link or disabled item safely using DOM methods.
function createSidebarItem(itemConfig, activeKey) {
  const listItem = document.createElement("li");

  if (itemConfig.disabled) {
    const disabledSpan = document.createElement("span");
    disabledSpan.className = "sidebar-link is-disabled";
    disabledSpan.setAttribute("aria-disabled", "true");

    const labelSpan = document.createElement("span");
    labelSpan.textContent = itemConfig.label;

    const tagSpan = document.createElement("span");
    tagSpan.className = "badge-coming-soon";
    tagSpan.textContent = "Coming soon";

    disabledSpan.appendChild(labelSpan);
    disabledSpan.appendChild(tagSpan);
    listItem.appendChild(disabledSpan);
    return listItem;
  }

  const link = document.createElement("a");
  link.href = itemConfig.href;
  link.className = "sidebar-link";
  if (itemConfig.key === activeKey) {
    link.classList.add("is-active");
    link.setAttribute("aria-current", "page");
  }

  const labelSpan = document.createElement("span");
  labelSpan.textContent = itemConfig.label;
  link.appendChild(labelSpan);

  if (itemConfig.key === "notifications") {
    const badge = document.createElement("span");
    badge.id = "sidebarUnreadBadge";
    badge.className = "badge-count";
    badge.hidden = true;
    badge.textContent = "0";
    link.appendChild(badge);
  }

  listItem.appendChild(link);
  return listItem;
}

// Render the left navy sidebar with all navigation items in the required order.
function renderSidebar(activeKey) {
  const sidebar = document.getElementById("appSidebar");
  if (!sidebar) {
    return;
  }

  sidebar.className = "app-sidebar";
  sidebar.setAttribute("aria-label", "Application sidebar");
  sidebar.replaceChildren();

  const brandLink = document.createElement("a");
  brandLink.href = "dashboard.html";
  brandLink.className = "sidebar-brand";

  const brandIcon = document.createElement("span");
  brandIcon.className = "brand-icon";
  brandIcon.setAttribute("aria-hidden", "true");
  brandIcon.textContent = "U";

  const brandTextWrap = document.createElement("span");
  brandTextWrap.textContent = "UniSync";

  const tagline = document.createElement("span");
  tagline.className = "sidebar-tagline";
  tagline.textContent = "Connect Minds. Create Futures.";
  brandTextWrap.appendChild(tagline);

  brandLink.appendChild(brandIcon);
  brandLink.appendChild(brandTextWrap);
  sidebar.appendChild(brandLink);

  const navList = document.createElement("ul");
  navList.className = "sidebar-nav";

  const primaryItems = [
    { key: "dashboard", label: "Dashboard", href: "dashboard.html" },
    { key: "discover", label: "Discover", href: "discover-students.html" },
    { key: "opportunities", label: "Opportunities", href: "opportunities.html" },
    { key: "teams", label: "Teams", href: "my-teams.html" },
    { key: "messages", label: "Messages", disabled: true },
    { key: "notifications", label: "Notifications", href: "notifications.html" },
    { key: "profile", label: "Profile", href: "edit-my-profile.html" },
    { key: "settings", label: "Settings", href: "settings.html" }
  ];

  for (const item of primaryItems) {
    navList.appendChild(createSidebarItem(item, activeKey));
  }

  sidebar.appendChild(navList);

  const footer = document.createElement("div");
  footer.className = "sidebar-footer";

  const logoutButton = document.createElement("button");
  logoutButton.type = "button";
  logoutButton.className = "sidebar-link";
  logoutButton.textContent = "Logout";
  logoutButton.addEventListener("click", logoutCurrentUser);

  footer.appendChild(logoutButton);
  sidebar.appendChild(footer);
}

// Render the sticky top bar with mobile menu button, search box, notification bell, and avatar.
function renderTopbar(currentUser) {
  const topbar = document.getElementById("appTopbar");
  if (!topbar) {
    return;
  }

  topbar.className = "app-topbar";
  topbar.replaceChildren();

  const menuButton = document.createElement("button");
  menuButton.type = "button";
  menuButton.className = "icon-button mobile-menu-button";
  menuButton.setAttribute("aria-label", "Open navigation menu");
  menuButton.textContent = "\u2630";
  menuButton.addEventListener("click", function toggleMobileSidebar() {
    const sidebar = document.getElementById("appSidebar");
    const backdrop = document.getElementById("sidebarBackdrop");
    if (sidebar && backdrop) {
      sidebar.classList.toggle("is-open");
      backdrop.classList.toggle("is-open");
    }
  });
  topbar.appendChild(menuButton);

  const searchForm = document.createElement("form");
  searchForm.className = "topbar-search-form";
  searchForm.setAttribute("role", "search");

  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.className = "form-input";
  searchInput.placeholder = "Search students, skills, or interests...";
  searchInput.setAttribute("aria-label", "Search students");
  searchForm.appendChild(searchInput);

  searchForm.addEventListener("submit", function onTopbarSearch(event) {
    event.preventDefault();
    const keyword = searchInput.value.trim();
    const targetUrl = keyword
      ? "discover-students.html?search=" + encodeURIComponent(keyword)
      : "discover-students.html";
    window.location.href = targetUrl;
  });
  topbar.appendChild(searchForm);

  const actions = document.createElement("div");
  actions.className = "topbar-actions";

  const bellLink = document.createElement("a");
  bellLink.href = "notifications.html";
  bellLink.className = "icon-button";
  bellLink.setAttribute("aria-label", "View notifications");
  bellLink.textContent = "\uD83D\uDD14";

  const bellBadge = document.createElement("span");
  bellBadge.id = "topbarUnreadBadge";
  bellBadge.className = "badge-count";
  bellBadge.hidden = true;
  bellBadge.textContent = "0";
  bellLink.appendChild(bellBadge);
  actions.appendChild(bellLink);

  const avatarLink = document.createElement("a");
  avatarLink.href = "edit-my-profile.html";
  avatarLink.className = "avatar avatar-sm";
  avatarLink.setAttribute("aria-label", "Edit my profile");
  avatarLink.textContent = getInitials(currentUser.fullName);
  actions.appendChild(avatarLink);

  topbar.appendChild(actions);
}

// Render a compact bottom navigation bar on mobile screens.
function renderMobileBottomNav(activeKey) {
  const bottomNav = document.getElementById("mobileBottomNav");
  if (!bottomNav) {
    return;
  }

  bottomNav.className = "mobile-bottom-nav";
  bottomNav.setAttribute("aria-label", "Mobile navigation");
  bottomNav.replaceChildren();

  const items = [
    { key: "dashboard", label: "Home", href: "dashboard.html" },
    { key: "discover", label: "Discover", href: "discover-students.html" },
    { key: "opportunities", label: "Events", href: "opportunities.html" },
    { key: "teams", label: "Teams", href: "my-teams.html" },
    { key: "notifications", label: "Alerts", href: "notifications.html" }
  ];

  for (const item of items) {
    const link = document.createElement("a");
    link.href = item.href;
    link.className = "mobile-bottom-link";
    if (item.key === activeKey) {
      link.classList.add("is-active");
    }
    link.textContent = item.label;
    bottomNav.appendChild(link);
  }
}

// Update the unread notification badges in both the sidebar and top bar.
function updateUnreadNotificationBadges(unreadCount) {
  const count = Number(unreadCount) || 0;
  const badgeIds = ["sidebarUnreadBadge", "topbarUnreadBadge"];

  for (const id of badgeIds) {
    const badge = document.getElementById(id);
    if (!badge) {
      continue;
    }

    if (count > 0) {
      badge.textContent = count > 99 ? "99+" : String(count);
      badge.hidden = false;
    } else {
      badge.hidden = true;
    }
  }
}

// Fetch the unread notification count from /api/notifications so badges stay current.
async function refreshUnreadNotificationBadge() {
  try {
    const data = await requestApi("/notifications");
    updateUnreadNotificationBadges(data.unreadCount);
  } catch (error) {
    // Non-critical badge refresh; page-level error handling handles main failures.
  }
}

// Protect a private page, render the app shell, and return the authenticated user.
async function initializeAppShell(activeKey) {
  const currentUser = await requireAuthenticatedUser();

  const backdrop = document.getElementById("sidebarBackdrop");
  if (backdrop) {
    backdrop.addEventListener("click", function closeMobileSidebar() {
      const sidebar = document.getElementById("appSidebar");
      if (sidebar) {
        sidebar.classList.remove("is-open");
      }
      backdrop.classList.remove("is-open");
    });
  }

  renderSidebar(activeKey);
  renderTopbar(currentUser);
  renderMobileBottomNav(activeKey);
  refreshUnreadNotificationBadge();

  return currentUser;
}

