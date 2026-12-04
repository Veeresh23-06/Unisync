// Page script for team details: overview roster, role coverage, member invites, project links, and leave team.

let activeUser = null;
let currentTeam = null;

// Read the numeric team ID from the URL query string.
function getTeamIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const id = Number(params.get("id"));
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Switch between Overview, Members, Projects, and Discussion tabs cleanly.
function switchTab(tabKey) {
  const buttons = document.querySelectorAll(".tab-button");
  for (const button of buttons) {
    const isSelected = button.dataset.tab === tabKey;
    button.classList.toggle("is-active", isSelected);
    button.setAttribute("aria-selected", isSelected ? "true" : "false");
  }

  document.getElementById("tabPanelOverview").hidden = tabKey !== "overview";
  document.getElementById("tabPanelMembers").hidden = tabKey !== "members";
  document.getElementById("tabPanelProjects").hidden = tabKey !== "projects";
  document.getElementById("tabPanelDiscussion").hidden = tabKey !== "discussion";
}

// Render the role-coverage progress bar and chips comparing needed vs filled roles.
function renderRoleCoverage(team) {
  const summary = document.getElementById("roleCoverageSummary");
  const fill = document.getElementById("roleCoverageFill");
  const list = document.getElementById("roleCoverageList");
  list.replaceChildren();

  const roles = team.roleCoverage || [];
  if (roles.length === 0) {
    summary.textContent = "No linked opportunity role checklist.";
    fill.style.width = "100%";
    return;
  }

  const filledCount = roles.filter(function countFilled(role) {
    return role.isFilled;
  }).length;
  const percent = Math.round((filledCount / roles.length) * 100);

  summary.textContent = filledCount + " of " + roles.length + " needed roles filled";
  fill.style.width = percent + "%";

  for (const role of roles) {
    const badge = document.createElement("span");
    badge.className = role.isFilled ? "badge badge-success" : "chip chip-muted";
    badge.textContent = (role.isFilled ? "Filled: " : "Open: ") + role.roleName;
    list.appendChild(badge);
  }
}

// Render accepted member cards on the Overview tab safely without innerHTML.
function renderOverviewRoster(members) {
  const grid = document.getElementById("overviewRosterGrid");
  grid.replaceChildren();

  const acceptedMembers = members.filter(function onlyAccepted(member) {
    return member.status === "accepted";
  });

  for (const member of acceptedMembers) {
    const card = document.createElement("article");
    card.className = "card";
    card.style.display = "flex";
    card.style.alignItems = "center";
    card.style.gap = "12px";

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = getInitials(member.fullName);
    card.appendChild(avatar);

    const info = document.createElement("div");
    info.style.flex = "1";

    const nameRow = document.createElement("div");
    nameRow.style.display = "flex";
    nameRow.style.alignItems = "center";
    nameRow.style.gap = "8px";
    nameRow.style.flexWrap = "wrap";

    const link = document.createElement("a");
    link.href = "student-profile.html?id=" + encodeURIComponent(member.userId);
    link.style.fontWeight = "700";
    link.textContent = member.fullName;
    nameRow.appendChild(link);

    if (member.isLeader) {
      const leadBadge = document.createElement("span");
      leadBadge.className = "badge badge-success";
      leadBadge.textContent = "Team Lead";
      nameRow.appendChild(leadBadge);
    }

    const roleText = document.createElement("p");
    roleText.style.fontSize = "0.88rem";
    roleText.style.color = "var(--color-text-secondary)";
    roleText.style.marginBottom = "0";
    roleText.textContent = member.roleName + " · " + member.departmentName;

    info.appendChild(nameRow);
    info.appendChild(roleText);
    card.appendChild(info);
    grid.appendChild(card);
  }
}

// Render the full roster table (including invited/declined statuses) in the Members tab.
function renderMembersTable(members) {
  const tbody = document.getElementById("membersTableBody");
  tbody.replaceChildren();

  for (const member of members) {
    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    const profileLink = document.createElement("a");
    profileLink.href = "student-profile.html?id=" + encodeURIComponent(member.userId);
    profileLink.style.fontWeight = "600";
    profileLink.textContent = member.fullName;
    nameCell.appendChild(profileLink);

    const deptCell = document.createElement("td");
    deptCell.textContent = member.departmentName + " · Year " + member.studyYear;

    const roleCell = document.createElement("td");
    roleCell.textContent = member.roleName + (member.isLeader ? " (Lead)" : "");

    const statusCell = document.createElement("td");
    const statusBadge = document.createElement("span");
    if (member.status === "accepted") {
      statusBadge.className = "badge badge-success";
    } else if (member.status === "invited") {
      statusBadge.className = "badge badge-warning";
    } else {
      statusBadge.className = "badge badge-danger";
    }
    statusBadge.textContent = member.status;
    statusCell.appendChild(statusBadge);

    row.appendChild(nameCell);
    row.appendChild(deptCell);
    row.appendChild(roleCell);
    row.appendChild(statusCell);
    tbody.appendChild(row);
  }
}

// Render all team details and toggle leader/member action buttons.
function renderTeam(team) {
  currentTeam = team;

  document.getElementById("teamNameHeading").textContent = team.name;
  document.getElementById("teamTaglineText").textContent =
    team.tagline || "Collaborating across VTU departments.";

  document.getElementById("aboutTeamOpportunity").textContent = team.opportunityTitle
    ? "Linked Opportunity: " + team.opportunityTitle
    : "Independent collaboration team";
  document.getElementById("aboutTeamEvent").textContent = team.eventName
    ? team.eventName + (team.deadline ? " · Deadline: " + team.deadline : "")
    : "Member count: " +
      team.members.filter(function countAcc(m) {
        return m.status === "accepted";
      }).length +
      " / " +
      team.maxTeamSize;

  const isLeader = activeUser && activeUser.id === team.createdBy;
  document.getElementById("openInviteModalButton").hidden = !isLeader;
  document.getElementById("leaveTeamButton").hidden = isLeader;

  renderRoleCoverage(team);
  renderOverviewRoster(team.members || []);
  renderMembersTable(team.members || []);
}

// Fetch team details from GET /api/teams/:id and project links from /api/teams/:id/project-links.
async function loadTeamPageData() {
  const teamId = getTeamIdFromUrl();
  const loadingBox = document.getElementById("teamLoading");
  const errorBox = document.getElementById("teamError");
  const contentBox = document.getElementById("teamContent");

  if (!teamId) {
    loadingBox.hidden = true;
    errorBox.textContent = "Invalid or missing team ID.";
    errorBox.hidden = false;
    return;
  }

  try {
    const teamData = await requestApi("/teams/" + teamId);
    loadingBox.hidden = true;
    renderTeam(teamData.team);
    contentBox.hidden = false;
    await loadProjectLinks();
  } catch (error) {
    loadingBox.hidden = true;
    errorBox.textContent = error.message;
    errorBox.hidden = false;
  }
}

// Load shared project links for the Projects tab.
async function loadProjectLinks() {
  const container = document.getElementById("projectLinksList");
  container.replaceChildren();

  try {
    const data = await requestApi("/teams/" + currentTeam.id + "/project-links");
    const links = data.links || [];

    if (links.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "No project links added yet.";
      container.appendChild(empty);
      return;
    }

    const list = document.createElement("div");
    list.style.display = "flex";
    list.style.flexDirection = "column";
    list.style.gap = "10px";

    for (const item of links) {
      const row = document.createElement("div");
      row.style.display = "flex";
      row.style.justifyContent = "space-between";
      row.style.alignItems = "center";
      row.style.padding = "10px 12px";
      row.style.border = "1px solid var(--color-border)";
      row.style.borderRadius = "var(--radius-md)";
      row.style.gap = "10px";

      const left = document.createElement("div");
      const safeHref = getSafeHttpUrl(item.url);

      if (safeHref) {
        const anchor = document.createElement("a");
        anchor.href = safeHref;
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
        anchor.style.fontWeight = "600";
        anchor.textContent = item.title;
        left.appendChild(anchor);
      } else {
        const titleSpan = document.createElement("strong");
        titleSpan.textContent = item.title;
        left.appendChild(titleSpan);
      }

      const meta = document.createElement("p");
      meta.style.fontSize = "0.82rem";
      meta.style.color = "var(--color-text-secondary)";
      meta.style.marginBottom = "0";
      meta.textContent = "Added by " + item.addedByName;
      left.appendChild(meta);
      row.appendChild(left);

      if (
        activeUser &&
        (activeUser.id === item.addedBy || activeUser.id === currentTeam.createdBy)
      ) {
        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "button button-danger button-sm";
        removeButton.textContent = "Remove";
        removeButton.addEventListener("click", function onDeleteLink() {
          deleteProjectLink(item.id);
        });
        row.appendChild(removeButton);
      }

      list.appendChild(row);
    }

    container.appendChild(list);
  } catch (error) {
    showToast(error.message, "error");
  }
}

// Add a new project link to the team via POST /api/teams/:id/project-links.
async function handleAddProjectLink(event) {
  event.preventDefault();
  try {
    await requestApi("/teams/" + currentTeam.id + "/project-links", {
      method: "POST",
      body: {
        title: document.getElementById("projectLinkTitleInput").value.trim(),
        url: document.getElementById("projectLinkUrlInput").value.trim()
      }
    });
    document.getElementById("projectLinkTitleInput").value = "";
    document.getElementById("projectLinkUrlInput").value = "";
    showToast("Project link added.", "success");
    await loadProjectLinks();
  } catch (error) {
    showToast(error.message, "error");
  }
}

// Delete a team project link via DELETE /api/teams/:id/project-links/:linkId.
async function deleteProjectLink(linkId) {
  try {
    await requestApi("/teams/" + currentTeam.id + "/project-links/" + linkId, {
      method: "DELETE"
    });
    showToast("Project link removed.", "success");
    await loadProjectLinks();
  } catch (error) {
    showToast(error.message, "error");
  }
}

// Search discoverable students inside the Invite Member modal.
async function searchStudentsToInvite(event) {
  if (event) {
    event.preventDefault();
  }

  const resultsBox = document.getElementById("inviteSearchResults");
  const errorBox = document.getElementById("inviteError");
  errorBox.hidden = true;
  resultsBox.replaceChildren();

  try {
    const keyword = document.getElementById("inviteSearchInput").value.trim();
    const params = new URLSearchParams({ limit: "8" });
    if (keyword) {
      params.set("search", keyword);
    }

    const data = await requestApi("/profiles?" + params.toString());
    const profiles = data.profiles || [];

    if (profiles.length === 0) {
      const empty = document.createElement("p");
      empty.style.color = "var(--color-text-secondary)";
      empty.textContent = "No matching students found.";
      resultsBox.appendChild(empty);
      return;
    }

    for (const profile of profiles) {
      const row = document.createElement("div");
      row.style.display = "flex";
      row.style.justifyContent = "space-between";
      row.style.alignItems = "center";
      row.style.padding = "8px 10px";
      row.style.border = "1px solid var(--color-border)";
      row.style.borderRadius = "var(--radius-md)";

      const info = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = profile.fullName;
      const meta = document.createElement("p");
      meta.style.fontSize = "0.82rem";
      meta.style.color = "var(--color-text-secondary)";
      meta.style.marginBottom = "0";
      meta.textContent = profile.departmentName + " · Year " + profile.studyYear;
      info.appendChild(name);
      info.appendChild(meta);

      const inviteButton = document.createElement("button");
      inviteButton.type = "button";
      inviteButton.className = "button button-primary button-sm";
      inviteButton.textContent = "Invite";
      inviteButton.addEventListener("click", function onInviteClick() {
        sendTeamInvitation(profile.userId);
      });

      row.appendChild(info);
      row.appendChild(inviteButton);
      resultsBox.appendChild(row);
    }
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.hidden = false;
  }
}

// Send an invitation to the chosen student via POST /api/teams/:id/invitations.
async function sendTeamInvitation(userId) {
  const errorBox = document.getElementById("inviteError");
  errorBox.hidden = true;

  const roleName =
    document.getElementById("inviteRoleInput").value.trim() || "Team Member";

  try {
    await requestApi("/teams/" + currentTeam.id + "/invitations", {
      method: "POST",
      body: {
        userId: userId,
        roleName: roleName
      }
    });
    showToast("Invitation sent!", "success");
    document.getElementById("inviteMemberModal").hidden = true;
    await loadTeamPageData();
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.hidden = false;
  }
}

// Leave the current team via DELETE /api/teams/:id/leave.
async function handleLeaveTeam() {
  try {
    await requestApi("/teams/" + currentTeam.id + "/leave", {
      method: "DELETE"
    });
    showToast("You left the team.", "success");
    window.location.href = "my-teams.html";
  } catch (error) {
    showToast(error.message, "error");
  }
}

// Initialize Team Details page, bind tabs, modal, project links, and leave handlers.
async function initializeTeamDetailsPage() {
  activeUser = await initializeAppShell("teams");

  const tabButtons = document.querySelectorAll(".tab-button");
  for (const button of tabButtons) {
    button.addEventListener("click", function onTabClick() {
      switchTab(button.dataset.tab);
    });
  }

  document
    .getElementById("addProjectLinkForm")
    .addEventListener("submit", handleAddProjectLink);

  document
    .getElementById("openInviteModalButton")
    .addEventListener("click", function openInviteModal() {
      document.getElementById("inviteMemberModal").hidden = false;
      searchStudentsToInvite();
    });

  document
    .getElementById("closeInviteModalButton")
    .addEventListener("click", function closeInviteModal() {
      document.getElementById("inviteMemberModal").hidden = true;
    });

  document
    .getElementById("inviteSearchForm")
    .addEventListener("submit", searchStudentsToInvite);

  document
    .getElementById("leaveTeamButton")
    .addEventListener("click", handleLeaveTeam);

  await loadTeamPageData();
}

document.addEventListener("DOMContentLoaded", initializeTeamDetailsPage);
