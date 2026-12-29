// Client-side authentication and safe DOM helper functions shared across UniSync pages.

// Verify the user has an active session via /api/auth/me; redirects to login.html if not signed in.
async function requireAuthenticatedUser() {
  const data = await requestApi("/auth/me");
  return data.user;
}

// Sign out by clearing the server httpOnly cookie and returning to login.html.
async function logoutCurrentUser() {
  try {
    await requestApi("/auth/logout", {
      method: "POST",
      skipAuthRedirect: true
    });
  } catch (error) {
    // Redirect to login even if the session was already expired.
  }

  window.location.href = "login.html?loggedOut=1";
}

// Build 1 or 2 uppercase initials from a student's full name for avatar circles.
function getInitials(fullName) {
  if (!fullName || typeof fullName !== "string") {
    return "US";
  }

  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// Validate that an external URL uses http or https before assigning it to an anchor href.
function getSafeHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") {
    return null;
  }

  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
    return null;
  } catch (error) {
    return null;
  }
}

// Toggle password visibility on an input field and update the button's aria-label.
function bindPasswordToggle(inputElement, toggleButton) {
  if (!inputElement || !toggleButton) {
    return;
  }

  toggleButton.addEventListener("click", function onToggleClick() {
    const isHidden = inputElement.type === "password";
    inputElement.type = isHidden ? "text" : "password";
    toggleButton.textContent = isHidden ? "Hide" : "Show";
    toggleButton.setAttribute(
      "aria-label",
      isHidden ? "Hide password" : "Show password"
    );
  });
}

// Show a temporary toast notification at the bottom-right corner of the screen.
function showToast(message, variant = "info") {
  let container = document.getElementById("toastContainer");

  if (!container) {
    container = document.createElement("div");
    container.id = "toastContainer";
    container.className = "toast-container";
    container.setAttribute("aria-live", "polite");
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = "toast";

  if (variant === "success") {
    toast.classList.add("toast-success");
  } else if (variant === "error") {
    toast.classList.add("toast-error");
  }

  toast.textContent = message;
  container.appendChild(toast);

  window.setTimeout(function removeToast() {
    toast.remove();
  }, 3500);
}

// Create a small LinkedIn badge DOM element indicating verified or linked LinkedIn presence.
function createLinkedInBadge(isVerified) {
  const badge = document.createElement("span");
  badge.className = "badge-linkedin";
  badge.title = isVerified
    ? "Signed in with LinkedIn"
    : "LinkedIn profile linked";

  const icon = document.createElement("span");
  icon.style.fontWeight = "800";
  icon.textContent = "in";

  const label = document.createElement("span");
  label.textContent = isVerified ? "LinkedIn Verified" : "LinkedIn";

  badge.appendChild(icon);
  badge.appendChild(label);
  return badge;
}

// Wire up a "Continue with LinkedIn" button to start LinkedIn OAuth or show a setup message.
function bindLinkedInAuthButton(button, showBannerFn) {
  if (!button) {
    return;
  }

  button.addEventListener("click", async function onLinkedInClick() {
    button.disabled = true;

    try {
      const status = await requestApi("/auth/linkedin/status", {
        skipAuthRedirect: true
      });

      if (!status || !status.configured) {
        if (typeof showBannerFn === "function") {
          showBannerFn(
            "LinkedIn Sign-In requires LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET in server/.env. You can still sign in with email and password or add your LinkedIn URL in your profile.",
            "error"
          );
        }
        button.disabled = false;
        return;
      }

      window.location.href = API_BASE_URL + "/auth/linkedin";
    } catch (error) {
      if (typeof showBannerFn === "function") {
        showBannerFn(error.message || "Could not start LinkedIn sign-in.", "error");
      }
      button.disabled = false;
    }
  });
}

// Render either an uploaded profile picture or crisp initials inside an avatar element.
function renderAvatarContent(avatarElement, fullName, avatarDataUrl) {
  if (!avatarElement) {
    return;
  }

  avatarElement.replaceChildren();

  if (avatarDataUrl && typeof avatarDataUrl === "string" && avatarDataUrl.startsWith("data:image/")) {
    const img = document.createElement("img");
    img.src = avatarDataUrl;
    img.alt = (fullName || "Student") + " profile picture";
    img.className = "avatar-image";
    avatarElement.appendChild(img);
    return;
  }

  avatarElement.textContent = getInitials(fullName);
}

// Resize a selected image file in the browser via <canvas> so uploads stay fast and lightweight.
function resizeImageFileToDataUrl(file, maxDimension, quality) {
  return new Promise(function handleResize(resolve, reject) {
    if (!file || !file.type || !file.type.startsWith("image/")) {
      reject(new Error("Please choose a PNG, JPEG, or WebP image file."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = function onReadError() {
      reject(new Error("Could not read the selected image."));
    };
    reader.onload = function onReadLoad() {
      const img = new Image();
      img.onerror = function onImgError() {
        reject(new Error("Selected file is not a valid image."));
      };
      img.onload = function onImgLoad() {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality || 0.85));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

// Build a LinkedIn-style achievement/project post card safely using DOM methods.
function buildPostCardElement(post, currentUserId, onDeletePost) {
  const card = document.createElement("article");
  card.className = "post-card";

  const header = document.createElement("div");
  header.style.display = "flex";
  header.style.justifyContent = "space-between";
  header.style.alignItems = "flex-start";
  header.style.gap = "12px";
  header.style.marginBottom = "10px";

  const authorRow = document.createElement("div");
  authorRow.style.display = "flex";
  authorRow.style.alignItems = "center";
  authorRow.style.gap = "12px";

  const avatar = document.createElement("div");
  avatar.className = "avatar avatar-sm";
  renderAvatarContent(avatar, post.authorName, post.authorAvatarDataUrl);
  authorRow.appendChild(avatar);

  const authorMeta = document.createElement("div");
  const nameLine = document.createElement("div");
  nameLine.style.display = "flex";
  nameLine.style.alignItems = "center";
  nameLine.style.flexWrap = "wrap";
  nameLine.style.gap = "6px";

  const authorLink = document.createElement("a");
  authorLink.href = "student-profile.html?id=" + encodeURIComponent(post.userId);
  authorLink.style.fontWeight = "700";
  authorLink.textContent = post.authorName;
  nameLine.appendChild(authorLink);

  if (post.authorLinkedinVerified) {
    nameLine.appendChild(createLinkedInBadge(true));
  }

  authorMeta.appendChild(nameLine);

  const subLine = document.createElement("div");
  subLine.style.fontSize = "0.82rem";
  subLine.style.color = "var(--color-text-secondary)";
  const dateText = post.createdAt ? new Date(post.createdAt).toLocaleDateString() : "";
  subLine.textContent =
    post.authorDepartment +
    " • Year " +
    post.authorStudyYear +
    (dateText ? " • " + dateText : "");
  authorMeta.appendChild(subLine);

  authorRow.appendChild(authorMeta);
  header.appendChild(authorRow);

  const rightMeta = document.createElement("div");
  rightMeta.style.display = "flex";
  rightMeta.style.alignItems = "center";
  rightMeta.style.gap = "8px";

  const categoryBadge = document.createElement("span");
  const safeCat = post.category || "achievement";
  categoryBadge.className = "badge badge-category-" + safeCat;
  categoryBadge.textContent = safeCat.charAt(0).toUpperCase() + safeCat.slice(1);
  rightMeta.appendChild(categoryBadge);

  if (Number(post.userId) === Number(currentUserId) && typeof onDeletePost === "function") {
    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "button button-ghost button-sm";
    deleteBtn.style.color = "var(--color-danger)";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", function handleDeleteClick() {
      onDeletePost(post.id, deleteBtn);
    });
    rightMeta.appendChild(deleteBtn);
  }

  header.appendChild(rightMeta);
  card.appendChild(header);

  const title = document.createElement("h3");
  title.style.fontSize = "1.05rem";
  title.style.marginBottom = "6px";
  title.textContent = post.title;
  card.appendChild(title);

  const body = document.createElement("p");
  body.style.color = "var(--color-text-secondary)";
  body.style.marginBottom = "0";
  body.style.whiteSpace = "pre-line";
  body.textContent = post.content;
  card.appendChild(body);

  if (post.imageDataUrl && post.imageDataUrl.startsWith("data:image/")) {
    const img = document.createElement("img");
    img.src = post.imageDataUrl;
    img.alt = post.title;
    img.className = "post-image-preview";
    card.appendChild(img);
  }

  const safeLink = getSafeHttpUrl(post.externalUrl);
  if (safeLink) {
    const linkWrap = document.createElement("div");
    linkWrap.style.marginTop = "12px";
    const link = document.createElement("a");
    link.href = safeLink;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "button button-secondary button-sm";
    link.textContent = "View Certificate / Project Link";
    linkWrap.appendChild(link);
    card.appendChild(linkWrap);
  }

  return card;
}

// Play rolling entry animation when switching between Sign In and Sign Up, and bind exit animation on switch links.
function bindAuthRollingTransition(expectedIncomingFlag, incomingClass, switchLinkId, outgoingFlag) {
  const card = document.querySelector(".auth-card");
  if (card) {
    try {
      const pending = sessionStorage.getItem("unisyncAuthTransition");
      if (pending === expectedIncomingFlag) {
        sessionStorage.removeItem("unisyncAuthTransition");
        card.classList.add(incomingClass);
      }
    } catch (e) {
      // Ignore storage errors.
    }
  }

  const switchLink = document.getElementById(switchLinkId);
  if (switchLink && card) {
    switchLink.addEventListener("click", function onSwitchAuthClick(event) {
      event.preventDefault();
      const targetHref = switchLink.getAttribute("href");
      try {
        sessionStorage.setItem("unisyncAuthTransition", outgoingFlag);
      } catch (e) {
        // Ignore storage errors.
      }
      card.classList.remove("auth-roll-in", "auth-roll-in-up");
      card.classList.add("auth-roll-out-up");
      window.setTimeout(function navigateAfterRoll() {
        window.location.href = targetHref;
      }, 260);
    });
  }
}

// Animate page-exit smoothly when clicking internal .html links (excluding hash links, new tabs, and auth roll links).
function bindSmoothPageTransitions() {
  document.addEventListener("click", function onDocumentLinkClick(event) {
    const link = event.target.closest("a[href]");
    if (!link) {
      return;
    }

    if (
      link.id === "switchToRegisterLink" ||
      link.id === "switchToLoginLink" ||
      link.target === "_blank" ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey
    ) {
      return;
    }

    const href = link.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("http") || href.startsWith("/api/")) {
      return;
    }

    event.preventDefault();
    document.body.classList.add("is-page-leaving");
    window.setTimeout(function navigateAfterLeave() {
      window.location.href = href;
    }, 180);
  });
}

document.addEventListener("DOMContentLoaded", bindSmoothPageTransitions);
