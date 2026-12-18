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
    { key: "dashboard", label: "My Profile", href: "dashboard.html" },
    { key: "discover", label: "Discover", href: "discover-students.html" },
    { key: "opportunities", label: "Opportunities", href: "opportunities.html" },
    { key: "teams", label: "Teams", href: "my-teams.html" },
    { key: "messages", label: "Messages", disabled: true },
    { key: "notifications", label: "Notifications", href: "notifications.html" },
    { key: "profile", label: "Edit Profile", href: "edit-my-profile.html" },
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

// Build a crisp 20x20 inline SVG icon safely via createElementNS.
function createNavSvgIcon(paths) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "20");
  svg.setAttribute("height", "20");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");

  for (const d of paths) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    svg.appendChild(path);
  }

  return svg;
}

// Render the sticky LinkedIn-style top navigation bar with brand, search, center icon tabs, and Me menu.
function renderTopbar(currentUser, activeKey) {
  const topbar = document.getElementById("appTopbar");
  if (!topbar) {
    return;
  }

  topbar.className = "app-topbar";
  topbar.replaceChildren();

  const inner = document.createElement("div");
  inner.className = "topbar-inner";

  // Left: Mobile menu button + Brand icon + Pill Search
  const left = document.createElement("div");
  left.className = "topbar-left";

  const menuButton = document.createElement("button");
  menuButton.type = "button";
  menuButton.className = "icon-button sidebar-toggle-button";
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
  left.appendChild(menuButton);

  const brandLink = document.createElement("a");
  brandLink.href = "dashboard.html";
  brandLink.className = "brand-mark";
  brandLink.setAttribute("aria-label", "UniSync Home");
  const brandIcon = document.createElement("span");
  brandIcon.className = "brand-icon";
  brandIcon.textContent = "U";
  brandLink.appendChild(brandIcon);
  left.appendChild(brandLink);

  const searchForm = document.createElement("form");
  searchForm.className = "topbar-search-form";
  searchForm.setAttribute("role", "search");

  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.className = "form-input";
  searchInput.placeholder = "Search students, skills, hackathons...";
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
  left.appendChild(searchForm);
  inner.appendChild(left);

  // Center: LinkedIn-style icon + label navigation tabs
  const nav = document.createElement("nav");
  nav.className = "topbar-nav";
  nav.setAttribute("aria-label", "Primary navigation");

  const navItems = [
    {
      key: "dashboard",
      label: "Home",
      href: "dashboard.html",
      paths: ["M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", "M9 22V12h6v10"]
    },
    {
      key: "discover",
      label: "Network",
      href: "discover-students.html",
      paths: ["M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2", "M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M23 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75"]
    },
    {
      key: "opportunities",
      label: "Opportunities",
      href: "opportunities.html",
      paths: ["M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z", "M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"]
    },
    {
      key: "teams",
      label: "Teams",
      href: "my-teams.html",
      paths: ["M12 2L2 7l10 5 10-5-10-5z", "M2 17l10 5 10-5", "M2 12l10 5 10-5"]
    },
    {
      key: "notifications",
      label: "Notifications",
      href: "notifications.html",
      paths: ["M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9", "M13.73 21a2 2 0 0 1-3.46 0"],
      hasBadge: true
    }
  ];

  for (const item of navItems) {
    const link = document.createElement("a");
    link.href = item.href;
    link.className = "topbar-nav-item";
    if (item.key === activeKey) {
      link.classList.add("is-active");
      link.setAttribute("aria-current", "page");
    }

    link.appendChild(createNavSvgIcon(item.paths));

    const label = document.createElement("span");
    label.textContent = item.label;
    link.appendChild(label);

    if (item.hasBadge) {
      const bellBadge = document.createElement("span");
      bellBadge.id = "topbarUnreadBadge";
      bellBadge.className = "badge-count";
      bellBadge.hidden = true;
      bellBadge.textContent = "";
      link.appendChild(bellBadge);
    }

    nav.appendChild(link);
  }
  inner.appendChild(nav);

  // Right: "Me ▾" Avatar & Dropdown Menu
  const actions = document.createElement("div");
  actions.className = "topbar-actions";

  const meTrigger = document.createElement("button");
  meTrigger.type = "button";
  meTrigger.className = "me-menu-trigger";
  meTrigger.setAttribute("aria-expanded", "false");
  meTrigger.setAttribute("aria-haspopup", "true");

  const avatarEl = document.createElement("span");
  avatarEl.className = "avatar avatar-sm";
  avatarEl.style.width = "26px";
  avatarEl.style.height = "26px";
  avatarEl.style.fontSize = "0.72rem";
  renderAvatarContent(avatarEl, currentUser.fullName, currentUser.avatarDataUrl);
  meTrigger.appendChild(avatarEl);

  const meLabel = document.createElement("span");
  meLabel.textContent = "Me \u25BE";
  meTrigger.appendChild(meLabel);
  actions.appendChild(meTrigger);

  const meDropdown = document.createElement("div");
  meDropdown.className = "me-menu-dropdown";
  meDropdown.hidden = true;

  const meHeader = document.createElement("div");
  meHeader.style.padding = "8px 10px 10px";
  meHeader.style.borderBottom = "1px solid var(--color-border)";
  meHeader.style.marginBottom = "6px";

  const meName = document.createElement("div");
  meName.style.fontWeight = "700";
  meName.style.fontSize = "0.95rem";
  meName.textContent = currentUser.fullName || "Student";
  meHeader.appendChild(meName);

  const meDept = document.createElement("div");
  meDept.style.fontSize = "0.8rem";
  meDept.style.color = "var(--color-text-secondary)";
  meDept.textContent =
    (currentUser.departmentName || "VTU Student") +
    (currentUser.studyYear ? " • Year " + currentUser.studyYear : "");
  meHeader.appendChild(meDept);
  meDropdown.appendChild(meHeader);

  const menuLinks = [
    { label: "My Profile & Feed", href: "dashboard.html" },
    { label: "Edit Profile & Photo", href: "edit-my-profile.html" },
    { label: "Settings & Privacy", href: "settings.html" },
    { label: "Report / Safety", href: "report-content.html" }
  ];

  for (const m of menuLinks) {
    const a = document.createElement("a");
    a.href = m.href;
    a.className = "action-menu-item";
    a.style.display = "block";
    a.textContent = m.label;
    meDropdown.appendChild(a);
  }

  const signOutBtn = document.createElement("button");
  signOutBtn.type = "button";
  signOutBtn.className = "action-menu-item is-danger";
  signOutBtn.style.borderTop = "1px solid var(--color-border)";
  signOutBtn.style.marginTop = "4px";
  signOutBtn.textContent = "Sign out";
  signOutBtn.addEventListener("click", logoutCurrentUser);
  meDropdown.appendChild(signOutBtn);

  actions.appendChild(meDropdown);

  meTrigger.addEventListener("click", function toggleMeDropdown(event) {
    event.stopPropagation();
    const willOpen = meDropdown.hidden;
    meDropdown.hidden = !willOpen;
    meTrigger.setAttribute("aria-expanded", String(willOpen));
  });

  document.addEventListener("click", function closeMeDropdownOutside(event) {
    if (!event.target.closest(".topbar-actions")) {
      meDropdown.hidden = true;
      meTrigger.setAttribute("aria-expanded", "false");
    }
  });

  inner.appendChild(actions);
  topbar.appendChild(inner);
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
      badge.textContent = "";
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

  const appShell = document.querySelector(".app-shell");
  if (appShell && window.innerWidth > 900) {
    try {
      if (localStorage.getItem("unisyncSidebarCollapsed") === "1") {
        appShell.classList.add("is-sidebar-collapsed");
      }
    } catch (e) {
      // Ignore storage errors.
    }
  }

  renderSidebar(activeKey);
  renderTopbar(currentUser, activeKey);
  renderMobileBottomNav(activeKey);
  refreshUnreadNotificationBadge();

  return currentUser;
}

