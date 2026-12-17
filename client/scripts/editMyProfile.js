// Page script for loading and saving the signed-in student's profile, skills, and interests.

let selectedSkills = [];
let selectedInterests = [];
let pendingAvatarDataUrl = undefined;

// Update the live bio character counter as the student types.
function updateBioCounter() {
  const bioInput = document.getElementById("profileBio");
  const counter = document.getElementById("bioCharCounter");
  counter.textContent = bioInput.value.length + " / 600";
}

// Update the profile completion ring and missing-fields hint.
function renderCompletionIndicator(completion) {
  const percent = Number(completion.percentage) || 0;
  document
    .getElementById("editCompletionRing")
    .style.setProperty("--completion-percent", String(percent));
  document.getElementById("editCompletionPercent").textContent = percent + "%";

  const missingEl = document.getElementById("editCompletionMissing");
  if (!completion.missingFields || completion.missingFields.length === 0) {
    missingEl.textContent = "Profile complete!";
  } else {
    missingEl.textContent = "Missing: " + completion.missingFields.join(", ");
  }
}

// Render the selected skill chips with remove buttons safely using DOM methods.
function renderSelectedSkills() {
  const container = document.getElementById("selectedSkillsChips");
  container.replaceChildren();

  for (let index = 0; index < selectedSkills.length; index++) {
    const skill = selectedSkills[index];
    const chip = document.createElement("span");
    chip.className = "chip";

    const label = document.createElement("span");
    label.textContent = skill.name + " (" + skill.level + ")";
    chip.appendChild(label);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "chip-remove";
    removeBtn.setAttribute("aria-label", "Remove skill " + skill.name);
    removeBtn.textContent = "\u00D7";
    removeBtn.addEventListener("click", function onRemoveSkill() {
      selectedSkills.splice(index, 1);
      renderSelectedSkills();
    });
    chip.appendChild(removeBtn);

    container.appendChild(chip);
  }
}

// Render the selected interest chips with remove buttons safely using DOM methods.
function renderSelectedInterests() {
  const container = document.getElementById("selectedInterestsChips");
  container.replaceChildren();

  for (let index = 0; index < selectedInterests.length; index++) {
    const interestName = selectedInterests[index];
    const chip = document.createElement("span");
    chip.className = "chip chip-muted";

    const label = document.createElement("span");
    label.textContent = interestName;
    chip.appendChild(label);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "chip-remove";
    removeBtn.setAttribute("aria-label", "Remove interest " + interestName);
    removeBtn.textContent = "\u00D7";
    removeBtn.addEventListener("click", function onRemoveInterest() {
      selectedInterests.splice(index, 1);
      renderSelectedInterests();
    });
    chip.appendChild(removeBtn);

    container.appendChild(chip);
  }
}

// Add a skill from the typeahead input if it is non-empty, unique, and within the 15-item limit.
function handleAddSkill() {
  const input = document.getElementById("skillTypeaheadInput");
  const levelSelect = document.getElementById("skillLevelSelect");
  const name = input.value.trim();

  if (!name) {
    return;
  }

  if (selectedSkills.length >= 15) {
    showToast("You can add up to 15 skills.", "error");
    return;
  }

  const alreadyAdded = selectedSkills.some(function matchName(item) {
    return item.name.toLowerCase() === name.toLowerCase();
  });

  if (alreadyAdded) {
    showToast("That skill is already added.", "info");
    input.value = "";
    return;
  }

  selectedSkills.push({
    name: name,
    level: levelSelect.value || "intermediate"
  });
  input.value = "";
  renderSelectedSkills();
}

// Add an interest from the typeahead input if it is non-empty, unique, and within the 15-item limit.
function handleAddInterest() {
  const input = document.getElementById("interestTypeaheadInput");
  const name = input.value.trim();

  if (!name) {
    return;
  }

  if (selectedInterests.length >= 15) {
    showToast("You can add up to 15 interests.", "error");
    return;
  }

  const alreadyAdded = selectedInterests.some(function matchName(item) {
    return item.toLowerCase() === name.toLowerCase();
  });

  if (alreadyAdded) {
    showToast("That interest is already added.", "info");
    input.value = "";
    return;
  }

  selectedInterests.push(name);
  input.value = "";
  renderSelectedInterests();
}

// Save the updated profile to PUT /api/me/profile and refresh the completion ring.
async function handleProfileSubmit(event) {
  event.preventDefault();

  const alertBox = document.getElementById("editProfileAlert");
  const saveButton = document.getElementById("saveProfileButton");
  alertBox.hidden = true;

  saveButton.disabled = true;
  saveButton.textContent = "Saving...";

  try {
    await requestApi("/me/profile", {
      method: "PUT",
      body: {
        fullName: document.getElementById("profileFullName").value.trim(),
        departmentId: Number(document.getElementById("profileDepartment").value),
        studyYear: Number(document.getElementById("profileStudyYear").value),
        bio: document.getElementById("profileBio").value.trim(),
        availability: document.getElementById("profileAvailability").value.trim(),
        githubUrl: document.getElementById("profileGithubUrl").value.trim(),
        portfolioUrl: document.getElementById("profilePortfolioUrl").value.trim(),
        linkedinUrl: document.getElementById("profileLinkedinUrl").value.trim(),
        otherSocialUrl: document.getElementById("profileOtherSocialUrl").value.trim(),
        avatarDataUrl: pendingAvatarDataUrl,
        isVisible: document.getElementById("profileVisibilityToggle").checked,
        skills: selectedSkills,
        interests: selectedInterests
      }
    });

    const completion = await requestApi("/me/profile-completion");
    renderCompletionIndicator(completion);
    showToast("Profile updated successfully!", "success");
  } catch (error) {
    const errorDetail =
      error.errors && error.errors.length > 0
        ? error.errors.map(function getMsg(e) { return e.message; }).join(" ")
        : error.message;
    alertBox.className = "alert alert-error";
    alertBox.textContent = errorDetail || "Could not save profile.";
    alertBox.hidden = false;
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = "Save Profile";
  }
}

// Load profile, dropdown options, and completion data when edit-my-profile.html opens.
async function initializeEditProfilePage() {
  const loadingBox = document.getElementById("editProfileLoading");
  const alertBox = document.getElementById("editProfileAlert");
  const form = document.getElementById("editProfileForm");

  try {
    await initializeAppShell("profile");

    const [profileData, deptData, skillData, interestData, completionData] =
      await Promise.all([
        requestApi("/me/profile"),
        requestApi("/departments"),
        requestApi("/skills"),
        requestApi("/interests"),
        requestApi("/me/profile-completion")
      ]);

    const deptSelect = document.getElementById("profileDepartment");
    for (const dept of deptData.departments) {
      const option = document.createElement("option");
      option.value = String(dept.id);
      option.textContent = dept.name;
      deptSelect.appendChild(option);
    }

    const skillsDatalist = document.getElementById("editSkillsDatalist");
    for (const skill of skillData.skills) {
      const option = document.createElement("option");
      option.value = skill.name;
      skillsDatalist.appendChild(option);
    }

    const interestsDatalist = document.getElementById("editInterestsDatalist");
    for (const interest of interestData.interests) {
      const option = document.createElement("option");
      option.value = interest.name;
      interestsDatalist.appendChild(option);
    }

    const profile = profileData.profile;
    document.getElementById("profileFullName").value = profile.fullName || "";
    document.getElementById("profileDepartment").value = String(profile.departmentId || "");
    document.getElementById("profileStudyYear").value = String(profile.studyYear || 1);
    document.getElementById("profileBio").value = profile.bio || "";
    document.getElementById("profileAvailability").value = profile.availability || "";
    document.getElementById("profileGithubUrl").value = profile.githubUrl || "";
    document.getElementById("profilePortfolioUrl").value = profile.portfolioUrl || "";
    document.getElementById("profileLinkedinUrl").value = profile.linkedinUrl || "";
    document.getElementById("profileOtherSocialUrl").value = profile.otherSocialUrl || "";
    document.getElementById("profileLinkedinVerifiedBadge").hidden = !profile.linkedinVerified;
    document.getElementById("profileVisibilityToggle").checked = Boolean(profile.isVisible);

    const avatarPreview = document.getElementById("editAvatarPreview");
    const removeAvatarBtn = document.getElementById("removeAvatarButton");
    pendingAvatarDataUrl = profile.avatarDataUrl || "";
    renderAvatarContent(avatarPreview, profile.fullName, pendingAvatarDataUrl);
    removeAvatarBtn.hidden = !pendingAvatarDataUrl;

    document.getElementById("avatarFileInput").addEventListener("change", async function onAvatarPick(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) {
        return;
      }
      try {
        pendingAvatarDataUrl = await resizeImageFileToDataUrl(file, 256, 0.85);
        renderAvatarContent(avatarPreview, profile.fullName, pendingAvatarDataUrl);
        removeAvatarBtn.hidden = false;
        showToast("Photo ready! Click Save Profile to apply.", "info");
      } catch (err) {
        showToast(err.message || "Could not process image.", "error");
      }
    });

    removeAvatarBtn.addEventListener("click", function onRemoveAvatar() {
      pendingAvatarDataUrl = "";
      document.getElementById("avatarFileInput").value = "";
      renderAvatarContent(avatarPreview, profile.fullName, "");
      removeAvatarBtn.hidden = true;
    });

    selectedSkills = (profile.skills || []).map(function mapSkill(item) {
      return { name: item.name, level: item.level || "intermediate" };
    });
    selectedInterests = (profile.interests || []).map(function mapInterest(item) {
      return item.name;
    });

    updateBioCounter();
    renderSelectedSkills();
    renderSelectedInterests();
    renderCompletionIndicator(completionData);

    document.getElementById("profileBio").addEventListener("input", updateBioCounter);
    document.getElementById("addSkillButton").addEventListener("click", handleAddSkill);
    document.getElementById("addInterestButton").addEventListener("click", handleAddInterest);
    form.addEventListener("submit", handleProfileSubmit);

    loadingBox.hidden = true;
    form.hidden = false;
  } catch (error) {
    loadingBox.hidden = true;
    alertBox.className = "alert alert-error";
    alertBox.textContent = error.message || "Could not load your profile.";
    alertBox.hidden = false;
  }
}

document.addEventListener("DOMContentLoaded", initializeEditProfilePage);
