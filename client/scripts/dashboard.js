// Page script for loading dashboard summary stats, upcoming opportunities, and suggested teammates.

// Render the list of upcoming opportunities safely without innerHTML.
function renderUpcomingOpportunities(opportunities) {
  const container = document.getElementById("upcomingOpportunitiesList");
  container.replaceChildren();

  if (!opportunities || opportunities.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No upcoming open opportunities yet.";
    container.appendChild(empty);
    return;
  }

  for (const item of opportunities) {
    const row = document.createElement("div");
    row.style.padding = "12px 0";
    row.style.borderBottom = "1px solid var(--color-border)";
    row.style.display = "flex";
    row.style.justifyContent = "space-between";
    row.style.alignItems = "center";
    row.style.gap = "12px";

    const info = document.createElement("div");

    const title = document.createElement("div");
    title.style.fontWeight = "700";
    title.textContent = item.title;
    info.appendChild(title);

    const meta = document.createElement("div");
    meta.className = "chip-list";
    meta.style.marginTop = "6px";

    if (item.eventName) {
      const eventChip = document.createElement("span");
      eventChip.className = "chip";
      eventChip.textContent = item.eventName;
      meta.appendChild(eventChip);
    }

    if (item.deadline) {
      const deadlineChip = document.createElement("span");
      deadlineChip.className = "chip chip-muted";
      deadlineChip.textContent = "Deadline: " + item.deadline;
      meta.appendChild(deadlineChip);
    }

    info.appendChild(meta);
    row.appendChild(info);

    const viewLink = document.createElement("a");
    viewLink.href = "opportunity-details.html?id=" + encodeURIComponent(item.id);
    viewLink.className = "button button-secondary button-sm";
    viewLink.textContent = "View";
    row.appendChild(viewLink);

    container.appendChild(row);
  }
}

// Send a collaboration request to a suggested teammate and disable the button on success.
async function handleSuggestedConnect(userId, button) {
  button.disabled = true;
  button.textContent = "Sending...";

  try {
    await requestApi("/connections", {
      method: "POST",
      body: {
        receiverId: userId,
        message: "Hi! I saw your profile on UniSync and would love to collaborate."
      }
    });

    button.textContent = "Request Sent";
    showToast("Collaboration request sent!", "success");
  } catch (error) {
    if (error.status === 409) {
      button.textContent = "Requested";
      showToast("A request or connection already exists.", "info");
    } else {
      button.disabled = false;
      button.textContent = "Connect";
      showToast(error.message || "Could not send request.", "error");
    }
  }
}

// Render the list of suggested teammates safely without innerHTML.
function renderSuggestedTeammates(teammates) {
  const container = document.getElementById("suggestedTeammatesList");
  container.replaceChildren();

  if (!teammates || teammates.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No teammate suggestions available right now.";
    container.appendChild(empty);
    return;
  }

  for (const student of teammates) {
    const row = document.createElement("div");
    row.style.padding = "12px 0";
    row.style.borderBottom = "1px solid var(--color-border)";
    row.style.display = "flex";
    row.style.justifyContent = "space-between";
    row.style.alignItems = "center";
    row.style.gap = "12px";

    const left = document.createElement("div");
    left.style.display = "flex";
    left.style.alignItems = "center";
    left.style.gap = "12px";

    const avatar = document.createElement("div");
    avatar.className = "avatar avatar-sm";
    avatar.textContent = getInitials(student.fullName);
    left.appendChild(avatar);

    const details = document.createElement("div");
    const nameLink = document.createElement("a");
    nameLink.href = "student-profile.html?id=" + encodeURIComponent(student.userId);
    nameLink.style.fontWeight = "700";
    nameLink.textContent = student.fullName;
    details.appendChild(nameLink);

    const subtext = document.createElement("div");
    subtext.style.fontSize = "0.84rem";
    subtext.style.color = "var(--color-text-secondary)";
    subtext.textContent = student.departmentName + " • Year " + student.studyYear;
    details.appendChild(subtext);

    left.appendChild(details);
    row.appendChild(left);

    const connectButton = document.createElement("button");
    connectButton.type = "button";
    connectButton.className = "button button-primary button-sm";
    connectButton.textContent = "Connect";
    connectButton.addEventListener("click", function onConnectClick() {
      handleSuggestedConnect(student.userId, connectButton);
    });
    row.appendChild(connectButton);

    container.appendChild(row);
  }
}

// Load dashboard summary data and populate all cards on dashboard.html.
async function initializeDashboardPage() {
  const loadingBox = document.getElementById("dashboardLoading");
  const errorBox = document.getElementById("dashboardError");
  const contentBox = document.getElementById("dashboardContent");

  try {
    const currentUser = await initializeAppShell("dashboard");
    const firstName = (currentUser.fullName || "Student").trim().split(/\s+/)[0];
    document.getElementById("welcomeHeading").textContent =
      "Welcome back, " + firstName + "!";

    const findForm = document.getElementById("findTeammateForm");
    findForm.addEventListener("submit", function onFindTeammate(event) {
      event.preventDefault();
      const term = document.getElementById("findTeammateInput").value.trim();
      const url = term
        ? "discover-students.html?search=" + encodeURIComponent(term)
        : "discover-students.html";
      window.location.href = url;
    });

    const summary = await requestApi("/dashboard/summary");

    document.getElementById("connectionsCount").textContent = String(
      summary.counts.connections
    );
    document.getElementById("teamsCount").textContent = String(summary.counts.teams);
    document.getElementById("opportunitiesCount").textContent = String(
      summary.counts.opportunities
    );

    const percent = Number(summary.counts.profileCompletion) || 0;
    document
      .getElementById("completionRing")
      .style.setProperty("--completion-percent", String(percent));
    document.getElementById("completionPercentLabel").textContent = percent + "%";

    renderUpcomingOpportunities(summary.upcomingOpportunities);
    renderSuggestedTeammates(summary.suggestedTeammates);

    loadingBox.hidden = true;
    contentBox.hidden = false;
  } catch (error) {
    loadingBox.hidden = true;
    errorBox.textContent = error.message || "Could not load dashboard.";
    errorBox.hidden = false;
  }
}

document.addEventListener("DOMContentLoaded", initializeDashboardPage);
