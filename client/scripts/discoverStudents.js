// Page script for searching, filtering, paginating, and connecting with student profiles.

let currentPage = 1;
let totalPages = 1;

// Populate the department, skill datalist, and interest dropdowns from the backend API.
async function loadDiscoverFilterOptions() {
  const [deptData, skillData, interestData] = await Promise.all([
    requestApi("/departments"),
    requestApi("/skills"),
    requestApi("/interests")
  ]);

  const deptSelect = document.getElementById("filterDepartment");
  for (const dept of deptData.departments) {
    const option = document.createElement("option");
    option.value = dept.name;
    option.textContent = dept.name;
    deptSelect.appendChild(option);
  }

  const skillDatalist = document.getElementById("skillsDatalist");
  for (const skill of skillData.skills) {
    const option = document.createElement("option");
    option.value = skill.name;
    skillDatalist.appendChild(option);
  }

  const interestSelect = document.getElementById("filterInterest");
  for (const interest of interestData.interests) {
    const option = document.createElement("option");
    option.value = interest.name;
    interestSelect.appendChild(option);
  }
}

// Send a collaboration request directly from a discovery card.
async function sendQuickConnectionRequest(targetUserId, button) {
  button.disabled = true;
  button.textContent = "Sending...";

  try {
    await requestApi("/connections", {
      method: "POST",
      body: {
        receiverId: targetUserId,
        message: "Hi! I found your profile on UniSync Discover and would love to connect."
      }
    });

    button.textContent = "Request Sent";
    showToast("Connection request sent!", "success");
  } catch (error) {
    if (error.status === 409) {
      button.textContent = "Requested";
      showToast("A request or connection already exists.", "info");
    } else {
      button.disabled = false;
      button.textContent = "Connect";
      showToast(error.message || "Failed to send request.", "error");
    }
  }
}

// Build one student profile card safely using DOM nodes only.
function buildStudentCard(profile) {
  const card = document.createElement("article");
  card.className = "card";
  card.style.display = "flex";
  card.style.flexDirection = "column";
  card.style.justifyContent = "space-between";
  card.style.gap = "14px";

  const top = document.createElement("div");

  const header = document.createElement("div");
  header.style.display = "flex";
  header.style.alignItems = "center";
  header.style.gap = "12px";
  header.style.marginBottom = "10px";

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  renderAvatarContent(avatar, profile.fullName, profile.avatarDataUrl);
  header.appendChild(avatar);

  const identity = document.createElement("div");
  const nameRow = document.createElement("div");
  nameRow.style.display = "flex";
  nameRow.style.alignItems = "center";
  nameRow.style.flexWrap = "wrap";
  nameRow.style.gap = "6px";

  const nameLink = document.createElement("a");
  nameLink.href = "student-profile.html?id=" + encodeURIComponent(profile.userId);
  nameLink.style.fontWeight = "700";
  nameLink.style.fontSize = "1rem";
  nameLink.textContent = profile.fullName;
  nameRow.appendChild(nameLink);

  if (profile.linkedinVerified || getSafeHttpUrl(profile.linkedinUrl)) {
    nameRow.appendChild(createLinkedInBadge(Boolean(profile.linkedinVerified)));
  }

  identity.appendChild(nameRow);

  const deptYear = document.createElement("div");
  deptYear.style.fontSize = "0.85rem";
  deptYear.style.color = "var(--color-text-secondary)";
  deptYear.textContent = profile.departmentName + " • Year " + profile.studyYear;
  identity.appendChild(deptYear);

  header.appendChild(identity);
  top.appendChild(header);

  if (profile.bio) {
    const bio = document.createElement("p");
    bio.style.fontSize = "0.88rem";
    bio.style.color = "var(--color-text-secondary)";
    bio.style.marginBottom = "10px";
    bio.textContent =
      profile.bio.length > 110 ? profile.bio.slice(0, 107) + "..." : profile.bio;
    top.appendChild(bio);
  }

  const chips = document.createElement("div");
  chips.className = "chip-list";
  const visibleSkills = (profile.skills || []).slice(0, 4);

  for (const skill of visibleSkills) {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.textContent = skill.name;
    chips.appendChild(chip);
  }

  if ((profile.skills || []).length > 4) {
    const moreChip = document.createElement("span");
    moreChip.className = "chip chip-muted";
    moreChip.textContent = "+" + (profile.skills.length - 4);
    chips.appendChild(moreChip);
  }

  top.appendChild(chips);
  card.appendChild(top);

  const actions = document.createElement("div");
  actions.style.display = "flex";
  actions.style.gap = "8px";

  const viewButton = document.createElement("a");
  viewButton.href = "student-profile.html?id=" + encodeURIComponent(profile.userId);
  viewButton.className = "button button-secondary button-sm";
  viewButton.style.flex = "1";
  viewButton.textContent = "View Profile";
  actions.appendChild(viewButton);

  const connectButton = document.createElement("button");
  connectButton.type = "button";
  connectButton.className = "button button-primary button-sm";
  connectButton.style.flex = "1";
  connectButton.textContent = "Connect";
  connectButton.addEventListener("click", function onCardConnectClick() {
    sendQuickConnectionRequest(profile.userId, connectButton);
  });
  actions.appendChild(connectButton);

  card.appendChild(actions);
  return card;
}

// Fetch filtered student profiles from GET /api/profiles and update grid + pagination.
async function fetchAndRenderProfiles(page) {
  const loadingBox = document.getElementById("discoverLoading");
  const errorBox = document.getElementById("discoverError");
  const emptyBox = document.getElementById("discoverEmpty");
  const grid = document.getElementById("discoverGrid");
  const pagination = document.getElementById("discoverPagination");

  loadingBox.hidden = false;
  errorBox.hidden = true;
  emptyBox.hidden = true;
  grid.hidden = true;
  pagination.hidden = true;

  const queryParams = new URLSearchParams();
  const search = document.getElementById("filterSearch").value.trim();
  const department = document.getElementById("filterDepartment").value;
  const skill = document.getElementById("filterSkill").value.trim();
  const interest = document.getElementById("filterInterest").value;

  if (search) queryParams.set("search", search);
  if (department) queryParams.set("department", department);
  if (skill) queryParams.set("skill", skill);
  if (interest) queryParams.set("interest", interest);
  queryParams.set("page", String(page));
  queryParams.set("limit", "12");

  try {
    const data = await requestApi("/profiles?" + queryParams.toString());
    loadingBox.hidden = true;

    currentPage = data.pagination.page;
    totalPages = data.pagination.totalPages;

    if (!data.profiles || data.profiles.length === 0) {
      emptyBox.hidden = false;
      return;
    }

    grid.replaceChildren();
    for (const profile of data.profiles) {
      grid.appendChild(buildStudentCard(profile));
    }
    grid.hidden = false;

    document.getElementById("paginationInfo").textContent =
      "Page " + currentPage + " of " + totalPages + " (" + data.pagination.totalCount + " students)";
    document.getElementById("prevPageButton").disabled = currentPage <= 1;
    document.getElementById("nextPageButton").disabled = currentPage >= totalPages;
    pagination.hidden = false;
  } catch (error) {
    loadingBox.hidden = true;
    document.getElementById("discoverErrorText").textContent =
      error.message || "Could not load student profiles.";
    errorBox.hidden = false;
  }
}

// Initialize filters, URL search params, and pagination handlers on discover-students.html.
async function initializeDiscoverPage() {
  try {
    await initializeAppShell("discover");
    await loadDiscoverFilterOptions();

    const urlParams = new URLSearchParams(window.location.search);
    const initialSearch = urlParams.get("search");
    if (initialSearch) {
      document.getElementById("filterSearch").value = initialSearch;
    }

    document
      .getElementById("discoverFilterForm")
      .addEventListener("submit", function onFilterSubmit(event) {
        event.preventDefault();
        fetchAndRenderProfiles(1);
      });

    document
      .getElementById("clearFiltersButton")
      .addEventListener("click", function onClearFilters() {
        document.getElementById("filterSearch").value = "";
        document.getElementById("filterDepartment").value = "";
        document.getElementById("filterSkill").value = "";
        document.getElementById("filterInterest").value = "";
        fetchAndRenderProfiles(1);
      });

    document
      .getElementById("discoverRetryButton")
      .addEventListener("click", function onRetry() {
        fetchAndRenderProfiles(currentPage);
      });

    document
      .getElementById("prevPageButton")
      .addEventListener("click", function onPrevPage() {
        if (currentPage > 1) {
          fetchAndRenderProfiles(currentPage - 1);
        }
      });

    document
      .getElementById("nextPageButton")
      .addEventListener("click", function onNextPage() {
        if (currentPage < totalPages) {
          fetchAndRenderProfiles(currentPage + 1);
        }
      });

    await fetchAndRenderProfiles(1);
  } catch (error) {
    document.getElementById("discoverLoading").hidden = true;
    document.getElementById("discoverErrorText").textContent =
      error.message || "Failed to initialize discovery page.";
    document.getElementById("discoverError").hidden = false;
  }
}

document.addEventListener("DOMContentLoaded", initializeDiscoverPage);
