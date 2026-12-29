// Page script for listing, filtering, and paginating opportunities.

let currentPage = 1;

// Format a deadline YYYY-MM-DD string into a human-friendly "closes in X days" label.
function formatDeadlineLabel(deadlineIso, status) {
  if (!deadlineIso) {
    return "No deadline listed";
  }

  if (status === "closed") {
    return "Closed (" + deadlineIso + ")";
  }

  const today = new Date();
  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const targetDate = new Date(deadlineIso + "T00:00:00");
  const diffDays = Math.ceil((targetDate - todayMidnight) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return "Deadline passed (" + deadlineIso + ")";
  }
  if (diffDays === 0) {
    return "Closes today (" + deadlineIso + ")";
  }
  if (diffDays === 1) {
    return "Closes in 1 day (" + deadlineIso + ")";
  }

  return "Closes in " + diffDays + " days (" + deadlineIso + ")";
}

// Build one opportunity card DOM element safely without innerHTML.
function createOpportunityCard(opportunity) {
  const card = document.createElement("article");
  card.className = "card";
  card.style.display = "flex";
  card.style.flexDirection = "column";
  card.style.justifyContent = "space-between";
  card.style.gap = "12px";

  const topSection = document.createElement("div");

  const headerRow = document.createElement("div");
  headerRow.className = "card-header";
  headerRow.style.marginBottom = "8px";

  const title = document.createElement("h2");
  title.className = "card-title";
  title.textContent = opportunity.title;

  const statusBadge = document.createElement("span");
  statusBadge.className =
    opportunity.status === "open" ? "badge badge-success" : "badge badge-warning";
  statusBadge.textContent = opportunity.status === "open" ? "Open" : "Closed";

  headerRow.appendChild(title);
  headerRow.appendChild(statusBadge);
  topSection.appendChild(headerRow);

  if (opportunity.eventName) {
    const eventMeta = document.createElement("p");
    eventMeta.style.fontSize = "0.88rem";
    eventMeta.style.fontWeight = "600";
    eventMeta.style.color = "var(--color-primary)";
    eventMeta.style.marginBottom = "6px";
    eventMeta.textContent = opportunity.eventName;
    topSection.appendChild(eventMeta);
  }

  const deadlineMeta = document.createElement("p");
  deadlineMeta.style.fontSize = "0.85rem";
  deadlineMeta.style.color = "var(--color-text-secondary)";
  deadlineMeta.style.marginBottom = "8px";
  deadlineMeta.textContent = formatDeadlineLabel(opportunity.deadline, opportunity.status);
  topSection.appendChild(deadlineMeta);

  const ownerMeta = document.createElement("p");
  ownerMeta.style.fontSize = "0.85rem";
  ownerMeta.style.color = "var(--color-text-muted)";
  ownerMeta.style.marginBottom = "10px";
  ownerMeta.textContent =
    "Posted by " + opportunity.ownerName + " (" + opportunity.ownerDepartment + ")";
  topSection.appendChild(ownerMeta);

  if (Array.isArray(opportunity.roles) && opportunity.roles.length > 0) {
    const chipList = document.createElement("div");
    chipList.className = "chip-list";
    for (const roleItem of opportunity.roles) {
      const chip = document.createElement("span");
      chip.className = "chip";
      chip.textContent = roleItem.requiredSkillName
        ? roleItem.roleName + " · " + roleItem.requiredSkillName
        : roleItem.roleName;
      chipList.appendChild(chip);
    }
    topSection.appendChild(chipList);
  }

  const footerRow = document.createElement("div");
  footerRow.style.display = "flex";
  footerRow.style.justifyContent = "space-between";
  footerRow.style.alignItems = "center";
  footerRow.style.gap = "8px";
  footerRow.style.flexWrap = "wrap";

  const unstopUrl =
    getSafeHttpUrl(opportunity.externalUrl) ||
    "https://unstop.com/hackathons?search=" + encodeURIComponent(opportunity.eventName || opportunity.title);

  const unstopLink = document.createElement("a");
  unstopLink.href = unstopUrl;
  unstopLink.target = "_blank";
  unstopLink.rel = "noopener noreferrer";
  unstopLink.className = "button button-secondary button-sm";
  unstopLink.textContent = "Register on Unstop \u2197";
  footerRow.appendChild(unstopLink);

  const viewLink = document.createElement("a");
  viewLink.href = "opportunity-details.html?id=" + encodeURIComponent(opportunity.id);
  viewLink.className = "button button-primary button-sm";
  viewLink.textContent = "View Details";

  footerRow.appendChild(viewLink);
  card.appendChild(topSection);
  card.appendChild(footerRow);

  return card;
}

// Fetch filtered opportunities from the backend API and update the grid and pagination controls.
async function loadOpportunities() {
  const loadingBox = document.getElementById("opportunitiesLoading");
  const errorBox = document.getElementById("opportunitiesError");
  const grid = document.getElementById("opportunitiesGrid");
  const emptyBox = document.getElementById("opportunitiesEmpty");
  const paginationBar = document.getElementById("opportunitiesPagination");

  loadingBox.hidden = false;
  errorBox.hidden = true;
  grid.hidden = true;
  emptyBox.hidden = true;
  paginationBar.hidden = true;

  try {
    const keyword = document.getElementById("keywordInput").value.trim();
    const status = document.getElementById("statusSelect").value;

    const params = new URLSearchParams();
    params.set("page", String(currentPage));
    params.set("limit", "9");
    if (keyword) {
      params.set("keyword", keyword);
    }
    if (status) {
      params.set("status", status);
    }

    const data = await requestApi("/opportunities?" + params.toString());
    const opportunities = data.opportunities || [];
    const pagination = data.pagination || { page: 1, totalPages: 1, totalCount: 0 };

    loadingBox.hidden = true;

    if (opportunities.length === 0) {
      emptyBox.hidden = false;
      return;
    }

    grid.replaceChildren();
    for (const item of opportunities) {
      grid.appendChild(createOpportunityCard(item));
    }
    grid.hidden = false;

    document.getElementById("paginationInfo").textContent =
      "Page " + pagination.page + " of " + pagination.totalPages + " (" + pagination.totalCount + " total)";
    document.getElementById("prevPageButton").disabled = pagination.page <= 1;
    document.getElementById("nextPageButton").disabled =
      pagination.page >= pagination.totalPages;
    paginationBar.hidden = pagination.totalPages <= 1;
  } catch (error) {
    loadingBox.hidden = true;
    errorBox.textContent = error.message;
    errorBox.hidden = false;
  }
}

// Wire filter form and pagination buttons after authenticating the user.
async function initializeOpportunitiesPage() {
  await initializeAppShell("opportunities");

  document
    .getElementById("opportunityFilterForm")
    .addEventListener("submit", function onFilterSubmit(event) {
      event.preventDefault();
      currentPage = 1;
      loadOpportunities();
    });

  document
    .getElementById("resetFilterButton")
    .addEventListener("click", function onResetFilters() {
      document.getElementById("keywordInput").value = "";
      document.getElementById("statusSelect").value = "open";
      currentPage = 1;
      loadOpportunities();
    });

  document
    .getElementById("prevPageButton")
    .addEventListener("click", function onPrevPage() {
      if (currentPage > 1) {
        currentPage -= 1;
        loadOpportunities();
      }
    });

  document
    .getElementById("nextPageButton")
    .addEventListener("click", function onNextPage() {
      currentPage += 1;
      loadOpportunities();
    });

  await loadOpportunities();
}

document.addEventListener("DOMContentLoaded", initializeOpportunitiesPage);
