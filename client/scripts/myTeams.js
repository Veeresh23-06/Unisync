// Page script for listing the user's teams, handling invitations, and creating new teams.

// Build one active team card safely without innerHTML.
function createTeamCard(team) {
  const card = document.createElement("article");
  card.className = "card";
  card.style.display = "flex";
  card.style.flexDirection = "column";
  card.style.justifyContent = "space-between";
  card.style.gap = "12px";

  const body = document.createElement("div");

  const header = document.createElement("div");
  header.className = "card-header";
  header.style.marginBottom = "6px";

  const title = document.createElement("h3");
  title.className = "card-title";
  title.textContent = team.name;

  const roleBadge = document.createElement("span");
  roleBadge.className = "chip";
  roleBadge.textContent = team.myRole;

  header.appendChild(title);
  header.appendChild(roleBadge);
  body.appendChild(header);

  if (team.tagline) {
    const tagline = document.createElement("p");
    tagline.style.fontSize = "0.9rem";
    tagline.style.color = "var(--color-text-secondary)";
    tagline.style.marginBottom = "8px";
    tagline.textContent = team.tagline;
    body.appendChild(tagline);
  }

  if (team.opportunityTitle) {
    const opp = document.createElement("p");
    opp.style.fontSize = "0.85rem";
    opp.style.color = "var(--color-primary)";
    opp.style.fontWeight = "600";
    opp.style.marginBottom = "6px";
    opp.textContent = "Opportunity: " + team.opportunityTitle;
    body.appendChild(opp);
  }

  const membersMeta = document.createElement("p");
  membersMeta.style.fontSize = "0.85rem";
  membersMeta.style.color = "var(--color-text-muted)";
  membersMeta.style.marginBottom = "0";
  membersMeta.textContent = team.memberCount + " of 6 members";
  body.appendChild(membersMeta);

  const footer = document.createElement("div");
  footer.style.display = "flex";
  footer.style.justifyContent = "flex-end";

  const openLink = document.createElement("a");
  openLink.href = "team-details.html?id=" + encodeURIComponent(team.id);
  openLink.className = "button button-primary button-sm";
  openLink.textContent = "Open Team";

  footer.appendChild(openLink);
  card.appendChild(body);
  card.appendChild(footer);

  return card;
}

// Build one pending team invitation card with Accept and Decline buttons.
function createInvitationCard(invitation) {
  const card = document.createElement("article");
  card.className = "card";
  card.style.backgroundColor = "var(--color-surface-subtle)";

  const title = document.createElement("h3");
  title.className = "card-title";
  title.style.marginBottom = "4px";
  title.textContent = invitation.teamName;
  card.appendChild(title);

  const detail = document.createElement("p");
  detail.style.fontSize = "0.9rem";
  detail.style.color = "var(--color-text-secondary)";
  detail.style.marginBottom = "12px";
  detail.textContent =
    invitation.invitedByName +
    " invited you as " +
    invitation.roleName +
    (invitation.opportunityTitle ? " for " + invitation.opportunityTitle : "");
  card.appendChild(detail);

  const actions = document.createElement("div");
  actions.style.display = "flex";
  actions.style.gap = "8px";

  const acceptButton = document.createElement("button");
  acceptButton.type = "button";
  acceptButton.className = "button button-primary button-sm";
  acceptButton.textContent = "Accept";
  acceptButton.addEventListener("click", function onAccept() {
    respondToInvitation(invitation.teamId, "accepted");
  });

  const declineButton = document.createElement("button");
  declineButton.type = "button";
  declineButton.className = "button button-secondary button-sm";
  declineButton.textContent = "Decline";
  declineButton.addEventListener("click", function onDecline() {
    respondToInvitation(invitation.teamId, "declined");
  });

  actions.appendChild(acceptButton);
  actions.appendChild(declineButton);
  card.appendChild(actions);

  return card;
}

// Send an accept or decline decision to PATCH /api/invitations/:id and reload teams.
async function respondToInvitation(teamId, status) {
  try {
    await requestApi("/invitations/" + teamId, {
      method: "PATCH",
      body: { status: status }
    });
    showToast("Invitation " + status + ".", "success");
    await loadMyTeams();
    refreshUnreadNotificationBadge();
  } catch (error) {
    showToast(error.message, "error");
  }
}

// Fetch the signed-in user's teams and pending invitations from GET /api/teams/mine.
async function loadMyTeams() {
  const loadingBox = document.getElementById("teamsLoading");
  const errorBox = document.getElementById("teamsError");
  const contentBox = document.getElementById("teamsContent");
  const invitesSection = document.getElementById("pendingInvitationsSection");
  const invitesList = document.getElementById("pendingInvitationsList");
  const teamsGrid = document.getElementById("myTeamsGrid");
  const teamsEmpty = document.getElementById("myTeamsEmpty");

  loadingBox.hidden = false;
  errorBox.hidden = true;
  contentBox.hidden = true;

  try {
    const data = await requestApi("/teams/mine");
    const teams = data.teams || [];
    const invitations = data.pendingInvitations || [];

    loadingBox.hidden = true;
    contentBox.hidden = false;

    invitesList.replaceChildren();
    if (invitations.length > 0) {
      for (const inv of invitations) {
        invitesList.appendChild(createInvitationCard(inv));
      }
      invitesSection.hidden = false;
    } else {
      invitesSection.hidden = true;
    }

    teamsGrid.replaceChildren();
    if (teams.length === 0) {
      teamsEmpty.hidden = false;
    } else {
      teamsEmpty.hidden = true;
      for (const team of teams) {
        teamsGrid.appendChild(createTeamCard(team));
      }
    }
  } catch (error) {
    loadingBox.hidden = true;
    errorBox.textContent = error.message;
    errorBox.hidden = false;
  }
}

// Load open opportunities into the Create Team modal dropdown.
async function loadOpenOpportunitiesForModal() {
  const select = document.getElementById("opportunitySelect");
  try {
    const data = await requestApi("/opportunities?status=open&limit=20");
    for (const opp of data.opportunities || []) {
      const option = document.createElement("option");
      option.value = String(opp.id);
      option.textContent = opp.title;
      select.appendChild(option);
    }
  } catch (error) {
    // Optional dropdown; keep independent option if opportunities fail to load.
  }
}

// Submit the Create Team modal form and open the newly created team page.
async function handleCreateTeamSubmit(event) {
  event.preventDefault();
  const errorBox = document.getElementById("createTeamError");
  errorBox.hidden = true;

  const oppValue = document.getElementById("opportunitySelect").value;

  try {
    const data = await requestApi("/teams", {
      method: "POST",
      body: {
        name: document.getElementById("teamNameInput").value.trim(),
        tagline: document.getElementById("teamTaglineInput").value.trim(),
        opportunityId: oppValue ? Number(oppValue) : null,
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

// Initialize My Teams page, bind modal handlers, and load teams.
async function initializeMyTeamsPage() {
  await initializeAppShell("teams");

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

  await Promise.all([loadMyTeams(), loadOpenOpportunitiesForModal()]);
}

document.addEventListener("DOMContentLoaded", initializeMyTeamsPage);
