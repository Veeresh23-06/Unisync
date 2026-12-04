// Page script for submitting safety reports and (for admins) reviewing open reports.

let activeUser = null;

// Pre-fill target type and ID when opened from a student profile or opportunity page.
function prefillTargetFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const userId = params.get("userId");
  const opportunityId = params.get("opportunityId");

  if (userId) {
    document.getElementById("reportTargetType").value = "user";
    document.getElementById("reportTargetId").value = userId;
  } else if (opportunityId) {
    document.getElementById("reportTargetType").value = "opportunity";
    document.getElementById("reportTargetId").value = opportunityId;
  }
}

// Submit a new safety report to POST /api/reports.
async function handleReportSubmit(event) {
  event.preventDefault();

  const successBox = document.getElementById("reportSuccess");
  const errorBox = document.getElementById("reportError");
  const submitButton = document.getElementById("submitReportButton");

  successBox.hidden = true;
  errorBox.hidden = true;
  submitButton.disabled = true;

  try {
    const targetType = document.getElementById("reportTargetType").value;
    const targetId = Number(document.getElementById("reportTargetId").value);
    const category = document.getElementById("reportReasonCategory").value;
    const details = document.getElementById("reportDetailsInput").value.trim();

    const combinedReason = details ? category + ": " + details : category;
    const payload = {
      reason: combinedReason.slice(0, 400)
    };

    if (targetType === "user") {
      payload.reportedUserId = targetId;
    } else {
      payload.reportedOpportunityId = targetId;
    }

    await requestApi("/reports", {
      method: "POST",
      body: payload
    });

    successBox.textContent = "Your report has been submitted for review. Thank you for helping keep UniSync safe.";
    successBox.hidden = false;
    document.getElementById("reportDetailsInput").value = "";
    showToast("Report submitted.", "success");

    if (activeUser && activeUser.role === "admin") {
      await loadAdminReports();
    }
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.hidden = false;
  } finally {
    submitButton.disabled = false;
  }
}

// Update a report's status (reviewed or dismissed) as an admin.
async function handleModerationAction(reportId, status) {
  try {
    await requestApi("/reports/" + reportId, {
      method: "PATCH",
      body: { status: status }
    });
    showToast("Report marked as " + status + ".", "success");
    await loadAdminReports();
  } catch (error) {
    showToast(error.message, "error");
  }
}

// Load open reports for admin review safely without innerHTML.
async function loadAdminReports() {
  const container = document.getElementById("adminReportsContainer");
  const errorBox = document.getElementById("adminReportsError");
  errorBox.hidden = true;
  container.replaceChildren();

  try {
    const data = await requestApi("/reports?status=open");
    const reports = data.reports || [];

    if (reports.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "No open reports right now.";
      container.appendChild(empty);
      return;
    }

    const wrap = document.createElement("div");
    wrap.className = "table-responsive";

    const table = document.createElement("table");
    table.className = "data-table";

    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    for (const heading of ["Reporter", "Target", "Reason", "Actions"]) {
      const th = document.createElement("th");
      th.textContent = heading;
      headRow.appendChild(th);
    }
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    for (const report of reports) {
      const row = document.createElement("tr");

      const reporterCell = document.createElement("td");
      reporterCell.textContent = report.reporterName;

      const targetCell = document.createElement("td");
      if (report.reportedUserId) {
        targetCell.textContent =
          "Student: " + (report.reportedUserName || "#" + report.reportedUserId);
      } else {
        targetCell.textContent =
          "Opportunity: " +
          (report.reportedOpportunityTitle || "#" + report.reportedOpportunityId);
      }

      const reasonCell = document.createElement("td");
      reasonCell.textContent = report.reason;

      const actionCell = document.createElement("td");
      actionCell.style.display = "flex";
      actionCell.style.gap = "8px";

      const reviewButton = document.createElement("button");
      reviewButton.type = "button";
      reviewButton.className = "button button-primary button-sm";
      reviewButton.textContent = "Mark Reviewed";
      reviewButton.addEventListener("click", function onReview() {
        handleModerationAction(report.id, "reviewed");
      });

      const dismissButton = document.createElement("button");
      dismissButton.type = "button";
      dismissButton.className = "button button-secondary button-sm";
      dismissButton.textContent = "Dismiss";
      dismissButton.addEventListener("click", function onDismiss() {
        handleModerationAction(report.id, "dismissed");
      });

      actionCell.appendChild(reviewButton);
      actionCell.appendChild(dismissButton);

      row.appendChild(reporterCell);
      row.appendChild(targetCell);
      row.appendChild(reasonCell);
      row.appendChild(actionCell);
      tbody.appendChild(row);
    }

    table.appendChild(tbody);
    wrap.appendChild(table);
    container.appendChild(wrap);
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.hidden = false;
  }
}

// Initialize Report Content page and show admin moderation queue only for admin users.
async function initializeReportContentPage() {
  activeUser = await initializeAppShell("settings");
  prefillTargetFromUrl();

  document
    .getElementById("reportForm")
    .addEventListener("submit", handleReportSubmit);

  if (activeUser && activeUser.role === "admin") {
    document.getElementById("adminModerationSection").hidden = false;
    document
      .getElementById("refreshReportsButton")
      .addEventListener("click", loadAdminReports);
    await loadAdminReports();
  }
}

document.addEventListener("DOMContentLoaded", initializeReportContentPage);
