// Page script for displaying incoming/outgoing connection requests and in-app notifications.

// Create a status badge element for accepted, declined, or pending requests.
function buildStatusBadge(status) {
  const badge = document.createElement("span");
  badge.className = "badge";

  if (status === "accepted") {
    badge.classList.add("badge-success");
    badge.textContent = "Accepted";
  } else if (status === "declined") {
    badge.classList.add("badge-danger");
    badge.textContent = "Declined";
  } else {
    badge.classList.add("badge-warning");
    badge.textContent = "Pending";
  }

  return badge;
}

// Accept or decline an incoming connection request via PATCH /api/connections/:id.
async function respondToConnection(requestId, status, actionRow) {
  const buttons = actionRow.querySelectorAll("button");
  for (const btn of buttons) {
    btn.disabled = true;
  }

  try {
    await requestApi("/connections/" + encodeURIComponent(requestId), {
      method: "PATCH",
      body: { status: status }
    });

    actionRow.replaceChildren(buildStatusBadge(status));
    showToast("Connection request " + status + ".", "success");
    refreshUnreadNotificationBadge();
  } catch (error) {
    for (const btn of buttons) {
      btn.disabled = false;
    }
    showToast(error.message || "Could not update connection request.", "error");
  }
}

// Render incoming connection requests with Accept and Decline buttons when pending.
function renderIncomingRequests(incoming) {
  const container = document.getElementById("incomingRequestsList");
  container.replaceChildren();

  if (!incoming || incoming.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No incoming connection requests yet.";
    container.appendChild(empty);
    return;
  }

  for (const item of incoming) {
    const row = document.createElement("div");
    row.style.padding = "12px 0";
    row.style.borderBottom = "1px solid var(--color-border)";
    row.style.display = "flex";
    row.style.flexDirection = "column";
    row.style.gap = "8px";

    const top = document.createElement("div");
    top.style.display = "flex";
    top.style.justifyContent = "space-between";
    top.style.alignItems = "center";
    top.style.gap = "12px";

    const identity = document.createElement("div");
    const nameLink = document.createElement("a");
    nameLink.href = "student-profile.html?id=" + encodeURIComponent(item.peerUserId);
    nameLink.style.fontWeight = "700";
    nameLink.textContent = item.fullName;
    identity.appendChild(nameLink);

    const meta = document.createElement("div");
    meta.style.fontSize = "0.84rem";
    meta.style.color = "var(--color-text-secondary)";
    meta.textContent = item.departmentName + " • Year " + item.studyYear;
    identity.appendChild(meta);
    top.appendChild(identity);

    const actionArea = document.createElement("div");
    actionArea.style.display = "flex";
    actionArea.style.gap = "6px";

    if (item.status === "pending") {
      const acceptButton = document.createElement("button");
      acceptButton.type = "button";
      acceptButton.className = "button button-primary button-sm";
      acceptButton.textContent = "Accept";
      acceptButton.addEventListener("click", function onAccept() {
        respondToConnection(item.id, "accepted", actionArea);
      });

      const declineButton = document.createElement("button");
      declineButton.type = "button";
      declineButton.className = "button button-secondary button-sm";
      declineButton.textContent = "Decline";
      declineButton.addEventListener("click", function onDecline() {
        respondToConnection(item.id, "declined", actionArea);
      });

      actionArea.appendChild(acceptButton);
      actionArea.appendChild(declineButton);
    } else {
      actionArea.appendChild(buildStatusBadge(item.status));
    }

    top.appendChild(actionArea);
    row.appendChild(top);

    if (item.message) {
      const msg = document.createElement("p");
      msg.style.fontSize = "0.88rem";
      msg.style.color = "var(--color-text-secondary)";
      msg.style.marginBottom = "0";
      msg.textContent = '"' + item.message + '"';
      row.appendChild(msg);
    }

    container.appendChild(row);
  }
}

// Render outgoing connection requests with their current status badges.
function renderOutgoingRequests(outgoing) {
  const container = document.getElementById("outgoingRequestsList");
  container.replaceChildren();

  if (!outgoing || outgoing.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "You have not sent any connection requests yet.";
    container.appendChild(empty);
    return;
  }

  for (const item of outgoing) {
    const row = document.createElement("div");
    row.style.padding = "12px 0";
    row.style.borderBottom = "1px solid var(--color-border)";
    row.style.display = "flex";
    row.style.justifyContent = "space-between";
    row.style.alignItems = "center";
    row.style.gap = "12px";

    const identity = document.createElement("div");
    const nameLink = document.createElement("a");
    nameLink.href = "student-profile.html?id=" + encodeURIComponent(item.peerUserId);
    nameLink.style.fontWeight = "700";
    nameLink.textContent = item.fullName;
    identity.appendChild(nameLink);

    const meta = document.createElement("div");
    meta.style.fontSize = "0.84rem";
    meta.style.color = "var(--color-text-secondary)";
    meta.textContent = item.departmentName + " • Year " + item.studyYear;
    identity.appendChild(meta);

    row.appendChild(identity);
    row.appendChild(buildStatusBadge(item.status));
    container.appendChild(row);
  }
}

// Mark one notification as read via PATCH /api/notifications/:id/read.
async function markSingleNotificationRead(notificationId, rowElement, buttonElement) {
  buttonElement.disabled = true;

  try {
    await requestApi("/notifications/" + encodeURIComponent(notificationId) + "/read", {
      method: "PATCH"
    });

    rowElement.style.backgroundColor = "transparent";
    buttonElement.remove();
    await refreshUnreadNotificationBadge();
  } catch (error) {
    buttonElement.disabled = false;
    showToast(error.message || "Could not mark notification as read.", "error");
  }
}

// Render the user's notifications list safely without innerHTML.
function renderNotificationsList(notifications) {
  const container = document.getElementById("notificationsList");
  container.replaceChildren();

  if (!notifications || notifications.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No notifications yet.";
    container.appendChild(empty);
    return;
  }

  for (const item of notifications) {
    const row = document.createElement("div");
    row.style.padding = "12px";
    row.style.borderBottom = "1px solid var(--color-border)";
    row.style.borderRadius = "var(--radius-sm)";
    row.style.display = "flex";
    row.style.justifyContent = "space-between";
    row.style.alignItems = "center";
    row.style.gap = "12px";

    if (!item.isRead) {
      row.style.backgroundColor = "var(--color-lavender-bg)";
    }

    const textWrap = document.createElement("div");
    const msg = document.createElement("div");
    msg.style.fontWeight = item.isRead ? "400" : "600";
    msg.textContent = item.message;
    textWrap.appendChild(msg);

    const typeHint = document.createElement("div");
    typeHint.className = "field-hint";
    typeHint.textContent = item.type.replace(/_/g, " ");
    textWrap.appendChild(typeHint);

    row.appendChild(textWrap);

    if (!item.isRead) {
      const markReadBtn = document.createElement("button");
      markReadBtn.type = "button";
      markReadBtn.className = "button button-secondary button-sm";
      markReadBtn.textContent = "Mark Read";
      markReadBtn.addEventListener("click", function onMarkRead() {
        markSingleNotificationRead(item.id, row, markReadBtn);
      });
      row.appendChild(markReadBtn);
    }

    container.appendChild(row);
  }
}

// Load connection requests and notifications when notifications.html opens.
async function initializeNotificationsPage() {
  const loadingBox = document.getElementById("notificationsLoading");
  const errorBox = document.getElementById("notificationsError");
  const contentBox = document.getElementById("notificationsContent");

  try {
    await initializeAppShell("notifications");

    const [requestsData, notificationsData] = await Promise.all([
      requestApi("/connections/requests"),
      requestApi("/notifications")
    ]);

    renderIncomingRequests(requestsData.incoming);
    renderOutgoingRequests(requestsData.outgoing);
    renderNotificationsList(notificationsData.notifications);
    updateUnreadNotificationBadges(notificationsData.unreadCount);

    loadingBox.hidden = true;
    contentBox.hidden = false;
  } catch (error) {
    loadingBox.hidden = true;
    errorBox.textContent = error.message || "Could not load notifications.";
    errorBox.hidden = false;
  }
}

document.addEventListener("DOMContentLoaded", initializeNotificationsPage);
