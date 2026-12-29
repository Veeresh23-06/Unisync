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
    viewLink.className = "button button-amber button-sm";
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
    renderAvatarContent(avatar, student.fullName, student.avatarDataUrl);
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
    connectButton.className = "button button-teal button-sm";
    connectButton.textContent = "Connect";
    connectButton.addEventListener("click", function onConnectClick() {
      handleSuggestedConnect(student.userId, connectButton);
    });
    row.appendChild(connectButton);

    container.appendChild(row);
  }
}

let activeUserId = null;
let pendingPostImageDataUrl = "";

// Load and render the campus achievements & posts feed.
async function loadPostsFeed() {
  const container = document.getElementById("postsFeedList");
  if (!container) {
    return;
  }

  const data = await requestApi("/posts");
  const posts = data.posts || [];
  container.replaceChildren();

  if (posts.length === 0) {
    const empty = document.createElement("div");
    empty.className = "card empty-state";
    empty.textContent = "No achievements or posts shared yet. Be the first to post above!";
    container.appendChild(empty);
    return;
  }

  for (const post of posts) {
    container.appendChild(
      buildPostCardElement(post, activeUserId, async function handleDelete(postId, button) {
        button.disabled = true;
        try {
          await requestApi("/posts/" + encodeURIComponent(postId), { method: "DELETE" });
          showToast("Post deleted.", "success");
          await loadPostsFeed();
        } catch (err) {
          button.disabled = false;
          showToast(err.message || "Could not delete post.", "error");
        }
      })
    );
  }
}

// Wire up the LinkedIn-style "Start a post" drawer, category shortcuts, and image resize.
function bindPostComposer() {
  const drawer = document.getElementById("postComposerDrawer");
  const openBtn = document.getElementById("openPostComposerBtn");
  const cancelBtn = document.getElementById("cancelPostComposerBtn");
  const categorySelect = document.getElementById("postCategorySelect");
  const titleInput = document.getElementById("postTitleInput");
  const form = document.getElementById("createPostForm");
  const imageInput = document.getElementById("postImageInput");
  const alertBox = document.getElementById("postComposerAlert");
  const submitButton = document.getElementById("publishPostButton");

  function openComposer(presetCategory) {
    if (drawer) {
      drawer.hidden = false;
    }
    if (presetCategory && categorySelect) {
      categorySelect.value = presetCategory;
    }
    if (titleInput) {
      titleInput.focus();
    }
  }

  const tabShareBtn = document.getElementById("tabShareUpdateBtn");
  if (tabShareBtn) {
    tabShareBtn.addEventListener("click", function onTabShareClick() {
      openComposer();
    });
  }

  if (openBtn) {
    openBtn.addEventListener("click", function onOpenClick() {
      openComposer();
    });
  }

  if (cancelBtn && drawer) {
    cancelBtn.addEventListener("click", function onCancelClick() {
      drawer.hidden = true;
    });
  }

  const shortcutButtons = document.querySelectorAll("[data-post-cat]");
  for (const btn of shortcutButtons) {
    btn.addEventListener("click", function onShortcutClick() {
      openComposer(btn.getAttribute("data-post-cat"));
    });
  }

  if (imageInput) {
    imageInput.addEventListener("change", async function onPostImagePick(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) {
        pendingPostImageDataUrl = "";
        return;
      }
      try {
        pendingPostImageDataUrl = await resizeImageFileToDataUrl(file, 960, 0.82);
        showToast("Post image attached!", "info");
      } catch (err) {
        pendingPostImageDataUrl = "";
        imageInput.value = "";
        showToast(err.message || "Could not attach image.", "error");
      }
    });
  }

  if (form) {
    form.addEventListener("submit", async function onPublishPost(event) {
      event.preventDefault();
      alertBox.hidden = true;
      submitButton.disabled = true;
      submitButton.textContent = "Publishing...";

      try {
        await requestApi("/posts", {
          method: "POST",
          body: {
            title: document.getElementById("postTitleInput").value.trim(),
            category: document.getElementById("postCategorySelect").value,
            content: document.getElementById("postContentInput").value.trim(),
            imageDataUrl: pendingPostImageDataUrl || undefined,
            externalUrl: document.getElementById("postExternalUrlInput").value.trim() || undefined
          }
        });

        form.reset();
        pendingPostImageDataUrl = "";
        if (drawer) {
          drawer.hidden = true;
        }
        showToast("Achievement posted!", "success");
        await loadPostsFeed();
      } catch (err) {
        const msg =
          err.errors && err.errors.length > 0
            ? err.errors.map(function getM(e) { return e.message; }).join(" ")
            : err.message;
        alertBox.className = "alert alert-error";
        alertBox.textContent = msg || "Could not publish post.";
        alertBox.hidden = false;
      } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Post";
      }
    });
  }
}

// Load My Profile summary data, achievements feed, and suggestions on dashboard.html.
async function initializeDashboardPage() {
  const loadingBox = document.getElementById("dashboardLoading");
  const errorBox = document.getElementById("dashboardError");
  const contentBox = document.getElementById("dashboardContent");

  try {
    const currentUser = await initializeAppShell("dashboard");
    activeUserId = currentUser.id;
    document.getElementById("welcomeHeading").textContent =
      currentUser.fullName || "My Profile";
    const subline = document.getElementById("myProfileSubline");
    if (subline && currentUser.departmentName) {
      subline.textContent =
        currentUser.departmentName +
        (currentUser.studyYear ? " • Year " + currentUser.studyYear : "") +
        " • Keep learning, collaborating, and growing";
    }
    renderAvatarContent(
      document.getElementById("myProfileBannerAvatar"),
      currentUser.fullName,
      currentUser.avatarDataUrl
    );
    renderAvatarContent(
      document.getElementById("composerAvatar"),
      currentUser.fullName,
      currentUser.avatarDataUrl
    );

    bindPostComposer();

    const [summary] = await Promise.all([
      requestApi("/dashboard/summary"),
      loadPostsFeed()
    ]);

    document.getElementById("connectionsCount").textContent = String(
      summary.counts.connections
    );
    document.getElementById("teamsCount").textContent = String(summary.counts.teams);
    document.getElementById("opportunitiesCount").textContent = String(
      summary.counts.opportunities
    );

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
