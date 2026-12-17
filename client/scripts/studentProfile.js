// Page script for viewing a student's public profile, connection status, and report/block actions.

let viewedUserId = null;

// Determine whether the signed-in user is connected, pending, or not connected with viewedUserId.
function resolveConnectionState(targetUserId, acceptedConnections, requestData) {
  const isConnected = acceptedConnections.some(function matchAccepted(item) {
    return Number(item.peerUserId) === targetUserId;
  });

  if (isConnected) {
    return "connected";
  }

  const hasPending =
    requestData.incoming.some(function matchIncoming(item) {
      return Number(item.peerUserId) === targetUserId && item.status === "pending";
    }) ||
    requestData.outgoing.some(function matchOutgoing(item) {
      return Number(item.peerUserId) === targetUserId && item.status === "pending";
    });

  if (hasPending) {
    return "pending";
  }

  return "none";
}

// Render the primary action button (Edit Profile, Connect, Request Pending, or Connected).
function renderPrimaryProfileAction(isOwnProfile, connectionState) {
  const container = document.getElementById("profilePrimaryAction");
  container.replaceChildren();

  if (isOwnProfile) {
    const editLink = document.createElement("a");
    editLink.href = "edit-my-profile.html";
    editLink.className = "button button-primary";
    editLink.textContent = "Edit My Profile";
    container.appendChild(editLink);
    return;
  }

  if (connectionState === "connected") {
    const badge = document.createElement("span");
    badge.className = "badge badge-success";
    badge.style.padding = "8px 14px";
    badge.style.fontSize = "0.88rem";
    badge.textContent = "Connected";
    container.appendChild(badge);
    return;
  }

  if (connectionState === "pending") {
    const pendingButton = document.createElement("button");
    pendingButton.type = "button";
    pendingButton.className = "button button-secondary";
    pendingButton.disabled = true;
    pendingButton.textContent = "Request Pending";
    container.appendChild(pendingButton);
    return;
  }

  const connectButton = document.createElement("button");
  connectButton.type = "button";
  connectButton.className = "button button-primary";
  connectButton.textContent = "Connect";
  connectButton.addEventListener("click", function openConnectModal() {
    document.getElementById("connectModal").hidden = false;
    document.getElementById("connectMessageInput").focus();
  });
  container.appendChild(connectButton);
}

// Render skills, interests, and safe external project links on the profile card.
function renderProfileDetails(profile) {
  renderAvatarContent(
    document.getElementById("profileAvatar"),
    profile.fullName,
    profile.avatarDataUrl
  );
  document.getElementById("profileFullName").textContent = profile.fullName;

  const linkedinBadgeHost = document.getElementById("profileLinkedinBadgeHost");
  if (linkedinBadgeHost) {
    linkedinBadgeHost.replaceChildren();
    if (profile.linkedinVerified || getSafeHttpUrl(profile.linkedinUrl)) {
      linkedinBadgeHost.appendChild(createLinkedInBadge(Boolean(profile.linkedinVerified)));
    }
  }

  document.getElementById("profileMeta").textContent =
    profile.departmentName + " • Year " + profile.studyYear;

  const availabilityBadge = document.getElementById("profileAvailability");
  if (profile.availability) {
    availabilityBadge.textContent = "Availability: " + profile.availability;
    availabilityBadge.hidden = false;
  }

  document.getElementById("profileBio").textContent =
    profile.bio || "This student has not added a bio yet.";

  const skillsList = document.getElementById("profileSkillsList");
  skillsList.replaceChildren();
  if (!profile.skills || profile.skills.length === 0) {
    const none = document.createElement("span");
    none.className = "field-hint";
    none.textContent = "No skills listed yet.";
    skillsList.appendChild(none);
  } else {
    for (const skill of profile.skills) {
      const chip = document.createElement("span");
      chip.className = "chip";
      chip.textContent = skill.name + " (" + skill.level + ")";
      skillsList.appendChild(chip);
    }
  }

  const interestsList = document.getElementById("profileInterestsList");
  interestsList.replaceChildren();
  if (!profile.interests || profile.interests.length === 0) {
    const none = document.createElement("span");
    none.className = "field-hint";
    none.textContent = "No interests listed yet.";
    interestsList.appendChild(none);
  } else {
    for (const interest of profile.interests) {
      const chip = document.createElement("span");
      chip.className = "chip chip-muted";
      chip.textContent = interest.name;
      interestsList.appendChild(chip);
    }
  }

  const linksList = document.getElementById("profileLinksList");
  linksList.replaceChildren();

  const safeGithub = getSafeHttpUrl(profile.githubUrl);
  const safePortfolio = getSafeHttpUrl(profile.portfolioUrl);
  const safeLinkedin = getSafeHttpUrl(profile.linkedinUrl);
  const safeOtherSocial = getSafeHttpUrl(profile.otherSocialUrl);

  if (safeLinkedin) {
    const link = document.createElement("a");
    link.href = safeLinkedin;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "button button-secondary button-sm";
    link.textContent = "LinkedIn";
    linksList.appendChild(link);
  }

  if (safeGithub) {
    const link = document.createElement("a");
    link.href = safeGithub;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "button button-secondary button-sm";
    link.textContent = "GitHub Profile";
    linksList.appendChild(link);
  }

  if (safePortfolio) {
    const link = document.createElement("a");
    link.href = safePortfolio;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "button button-secondary button-sm";
    link.textContent = "Portfolio / Demo";
    linksList.appendChild(link);
  }

  if (safeOtherSocial) {
    const link = document.createElement("a");
    link.href = safeOtherSocial;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "button button-secondary button-sm";
    link.textContent = "Other Social";
    linksList.appendChild(link);
  }

  if (!safeGithub && !safePortfolio && !safeLinkedin && !safeOtherSocial) {
    const none = document.createElement("span");
    none.className = "field-hint";
    none.textContent = "No project or social links added yet.";
    linksList.appendChild(none);
  }
}

// Wire up the "..." overflow menu, Connect modal, Report modal, and Block action.
function bindProfileActions() {
  const menuButton = document.getElementById("profileMenuButton");
  const menuList = document.getElementById("profileMenuList");

  menuButton.addEventListener("click", function toggleMenu() {
    const willOpen = menuList.hidden;
    menuList.hidden = !willOpen;
    menuButton.setAttribute("aria-expanded", String(willOpen));
  });

  document.addEventListener("click", function closeMenuOutside(event) {
    if (!event.target.closest("#profileOverflowMenuWrap")) {
      menuList.hidden = true;
      menuButton.setAttribute("aria-expanded", "false");
    }
  });

  const connectModal = document.getElementById("connectModal");
  document.getElementById("closeConnectModal").addEventListener("click", function close() {
    connectModal.hidden = true;
  });
  document.getElementById("cancelConnectModal").addEventListener("click", function cancel() {
    connectModal.hidden = true;
  });

  document
    .getElementById("connectModalForm")
    .addEventListener("submit", async function submitConnect(event) {
      event.preventDefault();
      const submitBtn = document.getElementById("submitConnectModal");
      submitBtn.disabled = true;
      submitBtn.textContent = "Sending...";

      try {
        await requestApi("/connections", {
          method: "POST",
          body: {
            receiverId: viewedUserId,
            message: document.getElementById("connectMessageInput").value.trim()
          }
        });
        connectModal.hidden = true;
        renderPrimaryProfileAction(false, "pending");
        showToast("Collaboration request sent!", "success");
      } catch (error) {
        showToast(error.message || "Could not send connection request.", "error");
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Send Request";
      }
    });

  const reportModal = document.getElementById("reportModal");
  document.getElementById("reportUserMenuItem").addEventListener("click", function openReport() {
    menuList.hidden = true;
    reportModal.hidden = false;
    document.getElementById("reportReasonInput").focus();
  });
  document.getElementById("closeReportModal").addEventListener("click", function close() {
    reportModal.hidden = true;
  });
  document.getElementById("cancelReportModal").addEventListener("click", function cancel() {
    reportModal.hidden = true;
  });

  document
    .getElementById("reportModalForm")
    .addEventListener("submit", async function submitReport(event) {
      event.preventDefault();
      const reason = document.getElementById("reportReasonInput").value.trim();
      const errorEl = document.getElementById("reportReasonError");
      errorEl.textContent = "";

      if (reason.length < 5) {
        errorEl.textContent = "Please provide at least 5 characters explaining the issue.";
        return;
      }

      const submitBtn = document.getElementById("submitReportModal");
      submitBtn.disabled = true;
      submitBtn.textContent = "Submitting...";

      try {
        await requestApi("/reports", {
          method: "POST",
          body: {
            reportedUserId: viewedUserId,
            reason: reason
          }
        });
        reportModal.hidden = true;
        document.getElementById("reportReasonInput").value = "";
        showToast("Report submitted for review.", "success");
      } catch (error) {
        errorEl.textContent = error.message || "Could not submit report.";
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Submit Report";
      }
    });

  document
    .getElementById("blockUserMenuItem")
    .addEventListener("click", async function handleBlockUser() {
      menuList.hidden = true;
      const confirmed = window.confirm(
        "Block this student? You will no longer see each other in discovery or send requests."
      );
      if (!confirmed) {
        return;
      }

      try {
        await requestApi("/blocks", {
          method: "POST",
          body: { blockedUserId: viewedUserId }
        });
        showToast("User blocked.", "success");
        window.location.href = "discover-students.html";
      } catch (error) {
        showToast(error.message || "Could not block user.", "error");
      }
    });
}

// Initialize the student profile page from the ?id= query parameter.
async function initializeStudentProfilePage() {
  const loadingBox = document.getElementById("profileLoading");
  const errorBox = document.getElementById("profileError");
  const contentBox = document.getElementById("profileContent");

  try {
    const currentUser = await initializeAppShell("discover");
    const params = new URLSearchParams(window.location.search);
    viewedUserId = Number(params.get("id")) || currentUser.id;

    const isOwnProfile = viewedUserId === currentUser.id;

    const [profileData, acceptedData, requestsData, postsData] = await Promise.all([
      requestApi("/profiles/" + encodeURIComponent(viewedUserId)),
      requestApi("/connections"),
      requestApi("/connections/requests"),
      requestApi("/posts/user/" + encodeURIComponent(viewedUserId))
    ]);

    renderProfileDetails(profileData.profile);

    const postsList = document.getElementById("studentPostsList");
    if (postsList) {
      postsList.replaceChildren();
      const posts = (postsData && postsData.posts) || [];
      if (posts.length === 0) {
        const none = document.createElement("span");
        none.className = "field-hint";
        none.textContent = "No achievements or posts shared yet.";
        postsList.appendChild(none);
      } else {
        for (const post of posts) {
          postsList.appendChild(buildPostCardElement(post, currentUser.id));
        }
      }
    }

    const connectionState = resolveConnectionState(
      viewedUserId,
      acceptedData.connections || [],
      requestsData
    );
    renderPrimaryProfileAction(isOwnProfile, connectionState);

    if (!isOwnProfile) {
      document.getElementById("profileOverflowMenuWrap").hidden = false;
      bindProfileActions();
    }

    loadingBox.hidden = true;
    contentBox.hidden = false;
  } catch (error) {
    loadingBox.hidden = true;
    errorBox.textContent = error.message || "Could not load student profile.";
    errorBox.hidden = false;
  }
}

document.addEventListener("DOMContentLoaded", initializeStudentProfilePage);
