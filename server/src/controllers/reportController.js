const { runQuery } = require("../configuration/databaseConnection");
const { ApplicationError } = require("../utilities/applicationError");

// Handle POST /api/reports so any signed-in student can report a user or opportunity.
async function createReport(request, response, next) {
  try {
    const reporterId = request.user.id;
    const reportedUserId = request.body.reportedUserId
      ? Number(request.body.reportedUserId)
      : null;
    const reportedOpportunityId = request.body.reportedOpportunityId
      ? Number(request.body.reportedOpportunityId)
      : null;
    const reason = request.body.reason.trim();

    if (reportedUserId && reportedUserId === reporterId) {
      return next(new ApplicationError(400, "You cannot report your own account."));
    }

    if (reportedUserId) {
      const userRows = await runQuery(
        "SELECT id FROM users WHERE id = ? LIMIT 1",
        [reportedUserId]
      );
      if (userRows.length === 0) {
        return next(new ApplicationError(404, "Reported user was not found."));
      }
    }

    if (reportedOpportunityId) {
      const oppRows = await runQuery(
        "SELECT id FROM opportunities WHERE id = ? LIMIT 1",
        [reportedOpportunityId]
      );
      if (oppRows.length === 0) {
        return next(new ApplicationError(404, "Reported opportunity was not found."));
      }
    }

    const result = await runQuery(
      `INSERT INTO reports (reporter_id, reported_user_id, reported_opportunity_id, reason, status)
       VALUES (?, ?, ?, ?, 'open')`,
      [reporterId, reportedUserId, reportedOpportunityId, reason]
    );

    return response.status(201).json({
      success: true,
      data: {
        report: {
          id: result.insertId,
          reportedUserId: reportedUserId,
          reportedOpportunityId: reportedOpportunityId,
          reason: reason,
          status: "open"
        }
      }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle GET /api/reports (admin only) to review submitted safety reports.
async function listReports(request, response, next) {
  try {
    const conditions = [];
    const parameters = [];

    if (request.query.status) {
      conditions.push("r.status = ?");
      parameters.push(request.query.status);
    }

    const whereClause =
      conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : "";

    const reports = await runQuery(
      `SELECT
         r.id,
         r.reporter_id AS reporterId,
         reporter_profile.full_name AS reporterName,
         r.reported_user_id AS reportedUserId,
         target_profile.full_name AS reportedUserName,
         r.reported_opportunity_id AS reportedOpportunityId,
         opp.title AS reportedOpportunityTitle,
         r.reason,
         r.status,
         r.created_at AS createdAt
       FROM reports r
       JOIN student_profiles reporter_profile ON reporter_profile.user_id = r.reporter_id
       LEFT JOIN student_profiles target_profile ON target_profile.user_id = r.reported_user_id
       LEFT JOIN opportunities opp ON opp.id = r.reported_opportunity_id
       ${whereClause}
       ORDER BY FIELD(r.status, 'open', 'reviewed', 'dismissed'), r.created_at DESC`,
      parameters
    );

    return response.status(200).json({
      success: true,
      data: {
        reports: reports
      }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle PATCH /api/reports/:id (admin only) to mark a report as reviewed or dismissed.
async function updateReportStatus(request, response, next) {
  try {
    const reportId = Number(request.params.id);
    const nextStatus = request.body.status;

    const existingRows = await runQuery(
      "SELECT id FROM reports WHERE id = ? LIMIT 1",
      [reportId]
    );

    if (existingRows.length === 0) {
      return next(new ApplicationError(404, "Report not found."));
    }

    await runQuery("UPDATE reports SET status = ? WHERE id = ?", [
      nextStatus,
      reportId
    ]);

    return response.status(200).json({
      success: true,
      data: {
        report: {
          id: reportId,
          status: nextStatus
        }
      }
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createReport,
  listReports,
  updateReportStatus
};

