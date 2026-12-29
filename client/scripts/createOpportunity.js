// Page script for validating and publishing a new hackathon or project opportunity.

let availableSkills = [];

// Add one dynamic role + required skill row to the roles list.
function addRoleRow() {
  const container = document.getElementById("rolesContainer");
  if (container.children.length >= 10) {
    showToast("You can add at most 10 roles.", "error");
    return;
  }

  const row = document.createElement("div");
  row.className = "two-column-grid";
  row.style.alignItems = "center";
  row.style.padding = "10px";
  row.style.border = "1px solid var(--color-border)";
  row.style.borderRadius = "var(--radius-md)";

  const roleInput = document.createElement("input");
  roleInput.type = "text";
  roleInput.className = "form-input";
  roleInput.placeholder = "Role name (e.g. Backend Developer)";
  roleInput.maxLength = 80;
  roleInput.required = true;
  roleInput.dataset.roleName = "true";

  const rightGroup = document.createElement("div");
  rightGroup.style.display = "flex";
  rightGroup.style.gap = "8px";
  rightGroup.style.alignItems = "center";

  const skillSelect = document.createElement("select");
  skillSelect.className = "form-select";
  skillSelect.dataset.requiredSkill = "true";

  const blankOption = document.createElement("option");
  blankOption.value = "";
  blankOption.textContent = "Any / no specific skill";
  skillSelect.appendChild(blankOption);

  for (const skill of availableSkills) {
    const option = document.createElement("option");
    option.value = String(skill.id);
    option.textContent = skill.name;
    skillSelect.appendChild(option);
  }

  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.className = "button button-danger button-sm";
  removeButton.textContent = "Remove";
  removeButton.addEventListener("click", function onRemoveRow() {
    row.remove();
  });

  rightGroup.appendChild(skillSelect);
  rightGroup.appendChild(removeButton);
  row.appendChild(roleInput);
  row.appendChild(rightGroup);
  container.appendChild(row);
}

// Collect all role rows from the form into the payload shape expected by POST /api/opportunities.
function collectRoleEntries() {
  const container = document.getElementById("rolesContainer");
  const roles = [];

  for (const row of container.children) {
    const roleInput = row.querySelector("[data-role-name]");
    const skillSelect = row.querySelector("[data-required-skill]");
    const roleName = roleInput ? roleInput.value.trim() : "";

    if (!roleName) {
      continue;
    }

    const entry = { roleName: roleName };
    if (skillSelect && skillSelect.value) {
      entry.requiredSkillId = Number(skillSelect.value);
    }
    roles.push(entry);
  }

  return roles;
}

// Display a clear error message and any field validation details returned by the server.
function showFormErrors(error) {
  const errorBox = document.getElementById("createOpportunityError");
  errorBox.replaceChildren();

  const heading = document.createElement("p");
  heading.style.marginBottom = error.errors && error.errors.length > 0 ? "6px" : "0";
  heading.textContent = error.message;
  errorBox.appendChild(heading);

  if (Array.isArray(error.errors) && error.errors.length > 0) {
    const list = document.createElement("ul");
    list.style.paddingLeft = "18px";
    list.style.marginBottom = "0";
    for (const item of error.errors) {
      const li = document.createElement("li");
      li.textContent = item.message;
      list.appendChild(li);
    }
    errorBox.appendChild(list);
  }

  errorBox.hidden = false;
}

// Submit the opportunity form to POST /api/opportunities and redirect to the new detail page.
async function handleCreateOpportunitySubmit(event) {
  event.preventDefault();

  const errorBox = document.getElementById("createOpportunityError");
  const submitButton = document.getElementById("submitOpportunityButton");
  errorBox.hidden = true;
  submitButton.disabled = true;

  try {
    const payload = {
      title: document.getElementById("titleInput").value.trim(),
      eventName: document.getElementById("eventNameInput").value.trim(),
      externalUrl: document.getElementById("externalUrlInput").value.trim(),
      deadline: document.getElementById("deadlineInput").value,
      description: document.getElementById("descriptionInput").value.trim(),
      roles: collectRoleEntries()
    };

    const data = await requestApi("/opportunities", {
      method: "POST",
      body: payload
    });

    showToast("Opportunity published!", "success");
    window.location.href =
      "opportunity-details.html?id=" + encodeURIComponent(data.opportunity.id);
  } catch (error) {
    showFormErrors(error);
    submitButton.disabled = false;
  }
}

// Initialize the page, load skills for role dropdowns, and add one starter role row.
async function initializeCreateOpportunityPage() {
  await initializeAppShell("opportunities");

  try {
    const skillsData = await requestApi("/skills");
    availableSkills = skillsData.skills || [];
  } catch (error) {
    availableSkills = [];
  }

  addRoleRow();

  document
    .getElementById("addRoleRowButton")
    .addEventListener("click", addRoleRow);

  document
    .getElementById("createOpportunityForm")
    .addEventListener("submit", handleCreateOpportunitySubmit);
}

document.addEventListener("DOMContentLoaded", initializeCreateOpportunityPage);
