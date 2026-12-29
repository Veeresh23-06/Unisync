// Page script for viewing one opportunity, editing/closing (owner only), and forming a team.

let activeUser = null;
let currentOpportunity = null;

// Read the numeric opportunity ID from the page query string.
function getOpportunityIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const id = Number(params.get("id"));
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Render the needed roles list for this opportunity safely without innerHTML.
function renderRolesList(roles) {
  const container = document.getElementById("opportunityRolesList");
  container.replaceChildren();

  if (!roles || roles.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No specific roles listed yet.";
    container.appendChild(empty);
    return;
  }

  const list = document.createElement("ul");
  list.style.listStyle = "none";
  list.style.display = "flex";
  list.style.flexDirection = "column";
  list.style.gap = "10px";

  for (const role of roles) {
    const item = document.createElement("li");
    item.style.display = "flex";
    item.style.justifyContent = "space-between";
    item.style.alignItems = "center";
    item.style.padding = "8px 12px";
    item.style.backgroundColor = "var(--color-surface-subtle)";
    item.style.borderRadius = "var(--radius-md)";

    const roleName = document.createElement("strong");
    roleName.textContent = role.roleName;
    item.appendChild(roleName);

    if (role.requiredSkillName) {
      const skillChip = document.createElement("span");
      skillChip.className = "chip";
      skillChip.textContent = role.requiredSkillName;
      item.appendChild(skillChip);
    }

    list.appendChild(item);
  }

  container.appendChild(list);
}

// Render teams already linked to this opportunity.
function renderLinkedTeams(teams) {
  const container = document.getElementById("opportunityTeamsList");
  container.replaceChildren();

  if (!teams || teams.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No teams created for this opportunity yet. Be the first!";
    container.appendChild(empty);
    return;
  }

  const list = document.createElement("div");
  list.style.display = "flex";
  list.style.flexDirection = "column";
  list.style.gap = "10px";

  for (const team of teams) {
    const row = document.createElement("div");
    row.style.padding = "10px 12px";
    row.style.border = "1px solid var(--color-border)";
    row.style.borderRadius = "var(--radius-md)";

    const name = document.createElement("strong");
    name.textContent = team.name;
    row.appendChild(name);

    const meta = document.createElement("p");
    meta.style.fontSize = "0.85rem";
    meta.style.color = "var(--color-text-secondary)";
    meta.style.marginBottom = "0";
    meta.textContent = (team.tagline ? team.tagline + " · " : "") + team.memberCount + " members";
    row.appendChild(meta);

    list.appendChild(row);
  }

  container.appendChild(list);
}

// Populate the page with fetched opportunity details and show owner-only controls when appropriate.
function renderOpportunity(opportunity) {
  currentOpportunity = opportunity;

  document.getElementById("opportunityTitle").textContent = opportunity.title;
  document.getElementById("opportunityEventMeta").textContent =
    opportunity.eventName || "Independent Student Project";
  document.getElementById("opportunityDeadlineMeta").textContent =
    "Deadline: " + (opportunity.deadline || "Not set");
  document.getElementById("opportunityDescription").textContent = opportunity.description;

  const badge = document.getElementById("opportunityStatusBadge");
  badge.className =
    opportunity.status === "open" ? "badge badge-success" : "badge badge-warning";
  badge.textContent = opportunity.status === "open" ? "Open" : "Closed";

  const unstopLink = document.getElementById("unstopRegisterLink");
  if (unstopLink) {
    unstopLink.href =
      getSafeHttpUrl(opportunity.externalUrl) ||
      "https://unstop.com/hackathons?search=" +
        encodeURIComponent(opportunity.eventName || opportunity.title);
  }

  const ownerLink = document.getElementById("opportunityOwnerLink");
  ownerLink.href = "student-profile.html?id=" + encodeURIComponent(opportunity.ownerId);
  ownerLink.textContent =
    opportunity.ownerName + " (" + opportunity.ownerDepartment + ", Year " + opportunity.ownerStudyYear + ")";

  document.getElementById("reportOpportunityLink").href =
    "report-content.html?opportunityId=" + encodeURIComponent(opportunity.id);

  const isOwner = activeUser && activeUser.id === opportunity.ownerId;
  document.getElementById("toggleEditOpportunityButton").hidden = !isOwner;
  document.getElementById("closeOpportunityButton").hidden =
    !isOwner || opportunity.status === "closed";

  document.getElementById("editTitleInput").value = opportunity.title;
  document.getElementById("editEventNameInput").value = opportunity.eventName || "";
  document.getElementById("editDeadlineInput").value = opportunity.deadline || "";
  document.getElementById("editDescriptionInput").value = opportunity.description;

  renderRolesList(opportunity.roles);
  renderLinkedTeams(opportunity.teams);
}

// Fetch the opportunity from GET /api/opportunities/:id.
async function loadOpportunityDetails() {
  const opportunityId = getOpportunityIdFromUrl();
  const loadingBox = document.getElementById("opportunityLoading");
  const errorBox = document.getElementById("opportunityError");
  const contentBox = document.getElementById("opportunityContent");

  if (!opportunityId) {
    loadingBox.hidden = true;
    errorBox.textContent = "Invalid or missing opportunity ID.";
    errorBox.hidden = false;
    return;
  }

  try {
    const data = await requestApi("/opportunities/" + opportunityId);
    loadingBox.hidden = true;
    renderOpportunity(data.opportunity);
    contentBox.hidden = false;
  } catch (error) {
    loadingBox.hidden = true;
    errorBox.textContent = error.message;
    errorBox.hidden = false;
  }
}

// Save edits submitted by the opportunity owner via PATCH /api/opportunities/:id.
async function handleEditOpportunitySubmit(event) {
  event.preventDefault();
  const errorBox = document.getElementById("editOpportunityError");
  errorBox.hidden = true;

  try {
    const data = await requestApi("/opportunities/" + currentOpportunity.id, {
      method: "PATCH",
      body: {
        title: document.getElementById("editTitleInput").value.trim(),
        eventName: document.getElementById("editEventNameInput").value.trim(),
        deadline: document.getElementById("editDeadlineInput").value,
        description: document.getElementById("editDescriptionInput").value.trim()
      }
    });

    document.getElementById("editOpportunityCard").hidden = true;
    renderOpportunity(data.opportunity);
    showToast("Opportunity updated.", "success");
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.hidden = false;
  }
}

// Close an open opportunity when the owner clicks Close Opportunity.
async function handleCloseOpportunity() {
  try {
    const data = await requestApi("/opportunities/" + currentOpportunity.id, {
      method: "PATCH",
      body: { status: "closed" }
    });
    renderOpportunity(data.opportunity);
    showToast("Opportunity closed.", "success");
  } catch (error) {
    showToast(error.message, "error");
  }
}

// Create a new team linked to this opportunity and navigate to team-details.html.
async function handleCreateTeamSubmit(event) {
  event.preventDefault();
  const errorBox = document.getElementById("createTeamError");
  errorBox.hidden = true;

  try {
    const data = await requestApi("/teams", {
      method: "POST",
      body: {
        name: document.getElementById("teamNameInput").value.trim(),
        tagline: document.getElementById("teamTaglineInput").value.trim(),
        opportunityId: currentOpportunity.id,
        leaderRoleName: document.getElementById("leaderRoleInput").value.trim() || "Team Lead"
      }
    });

    showToast("Team created!", "success");
    window.location.href = "team-details.html?id=" + encodeURIComponent(data.team.id);
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.hidden = false;
  }
}

// Initialize the opportunity details page and bind modal/owner event listeners.
async function initializeOpportunityDetailsPage() {
  activeUser = await initializeAppShell("opportunities");

  document
    .getElementById("toggleEditOpportunityButton")
    .addEventListener("click", function toggleEditCard() {
      const card = document.getElementById("editOpportunityCard");
      card.hidden = !card.hidden;
    });

  document
    .getElementById("cancelEditButton")
    .addEventListener("click", function cancelEdit() {
      document.getElementById("editOpportunityCard").hidden = true;
    });

  document
    .getElementById("editOpportunityForm")
    .addEventListener("submit", handleEditOpportunitySubmit);

  document
    .getElementById("closeOpportunityButton")
    .addEventListener("click", handleCloseOpportunity);

  document
    .getElementById("openCreateTeamModalButton")
    .addEventListener("click", function openModal() {
      document.getElementById("createTeamModal").hidden = false;
    });

  document
    .getElementById("cancelCreateTeamButton")
    .addEventListener("click", function closeModal() {
      document.getElementById("createTeamModal").hidden = true;
    });

  document
    .getElementById("createTeamForm")
    .addEventListener("submit", handleCreateTeamSubmit);

  await loadOpportunityDetails();
}

document.addEventListener("DOMContentLoaded", initializeOpportunityDetailsPage);
