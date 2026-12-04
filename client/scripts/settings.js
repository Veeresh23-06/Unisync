// Page script for profile visibility toggle, blocked users management, and account deletion.

// Render the list of users currently blocked by the signed-in student safely without innerHTML.
function renderBlockedUsers(blockedUsers) {
  const container = document.getElementById("blockedUsersList");
  container.replaceChildren();

  if (!blockedUsers || blockedUsers.length === 0) {
    const empty = document.createElement("p");
    empty.style.color = "var(--color-text-secondary)";
    empty.style.marginBottom = "0";
    empty.textContent = "You have not blocked any users.";
    container.appendChild(empty);
    return;
  }

  const list = document.createElement("div");
  list.style.display = "flex";
  list.style.flexDirection = "column";
  list.style.gap = "8px";

  for (const user of blockedUsers) {
    const row = document.createElement("div");
    row.style.display = "flex";
    row.style.justifyContent = "space-between";
    row.style.alignItems = "center";
    row.style.padding = "8px 12px";
    row.style.border = "1px solid var(--color-border)";
    row.style.borderRadius = "var(--radius-md)";

    const info = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = user.fullName;
    const dept = document.createElement("span");
    dept.style.fontSize = "0.85rem";
    dept.style.color = "var(--color-text-secondary)";
    dept.textContent = " (" + user.departmentName + ")";
    info.appendChild(name);
    info.appendChild(dept);

    const unblockButton = document.createElement("button");
    unblockButton.type = "button";
    unblockButton.className = "button button-secondary button-sm";
    unblockButton.textContent = "Unblock";
    unblockButton.addEventListener("click", function onUnblock() {
      unblockUser(user.userId);
    });

    row.appendChild(info);
    row.appendChild(unblockButton);
    list.appendChild(row);
  }

  container.appendChild(list);
}

// Unblock a user via DELETE /api/blocks/:userId and refresh the blocked list.
async function unblockUser(userId) {
  try {
    await requestApi("/blocks/" + userId, { method: "DELETE" });
    showToast("User unblocked.", "success");
    const blocksData = await requestApi("/blocks");
    renderBlockedUsers(blocksData.blockedUsers || []);
  } catch (error) {
    showToast(error.message, "error");
  }
}

// Update profile visibility via PATCH /api/me/visibility when the checkbox changes.
async function handleVisibilityToggle(event) {
  const checkbox = event.target;
  const nextVisible = checkbox.checked;

  try {
    await requestApi("/me/visibility", {
      method: "PATCH",
      body: { isVisible: nextVisible }
    });
    showToast(
      nextVisible ? "Your profile is now visible in discovery." : "Your profile is now hidden.",
      "success"
    );
  } catch (error) {
    checkbox.checked = !nextVisible;
    showToast(error.message, "error");
  }
}

// Permanently delete the signed-in user's account via DELETE /api/me/account.
async function handleConfirmDeleteAccount() {
  const confirmButton = document.getElementById("confirmDeleteAccountButton");
  confirmButton.disabled = true;

  try {
    await requestApi("/me/account", { method: "DELETE" });
    window.location.href = "register.html?deleted=1";
  } catch (error) {
    confirmButton.disabled = false;
    document.getElementById("deleteAccountModal").hidden = true;
    showToast(error.message, "error");
  }
}

// Load profile visibility and blocked users list from the backend API.
async function loadSettingsData() {
  const loadingBox = document.getElementById("settingsLoading");
  const errorBox = document.getElementById("settingsError");
  const contentBox = document.getElementById("settingsContent");

  try {
    const [profileData, blocksData] = await Promise.all([
      requestApi("/me/profile"),
      requestApi("/blocks")
    ]);

    document.getElementById("visibilityToggleCheckbox").checked = Boolean(
      profileData.profile.isVisible
    );
    renderBlockedUsers(blocksData.blockedUsers || []);

    loadingBox.hidden = true;
    contentBox.hidden = false;
  } catch (error) {
    loadingBox.hidden = true;
    errorBox.textContent = error.message;
    errorBox.hidden = false;
  }
}

// Initialize Settings page and bind toggle and delete modal listeners.
async function initializeSettingsPage() {
  await initializeAppShell("settings");

  document
    .getElementById("visibilityToggleCheckbox")
    .addEventListener("change", handleVisibilityToggle);

  document
    .getElementById("openDeleteAccountModalButton")
    .addEventListener("click", function openDeleteModal() {
      document.getElementById("deleteAccountModal").hidden = false;
    });

  document
    .getElementById("cancelDeleteAccountButton")
    .addEventListener("click", function closeDeleteModal() {
      document.getElementById("deleteAccountModal").hidden = true;
    });

  document
    .getElementById("confirmDeleteAccountButton")
    .addEventListener("click", handleConfirmDeleteAccount);

  await loadSettingsData();
}

document.addEventListener("DOMContentLoaded", initializeSettingsPage);
