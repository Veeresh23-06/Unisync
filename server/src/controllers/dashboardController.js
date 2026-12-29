const { runQuery } = require("../configuration/databaseConnection");
const { calculateProfileCompletion } = require("../utilities/profileCompletion");

// Find suggested teammates using the simple rule: skill match for user's open opportunities, else other departments.
async function findSuggestedTeammates(userId, userDepartmentId) {
  const neededSkillRows = await runQuery(
    `SELECT DISTINCT r.required_skill_id AS skillId
     FROM opportunities o
     JOIN opportunity_roles r ON r.opportunity_id = o.id
     WHERE o.owner_id = ?
       AND o.status = 'open'
       AND r.required_skill_id IS NOT NULL`,
    [userId]
  );

  let suggestions = [];
  const selectedIds = new Set([userId]);

  if (neededSkillRows.length > 0) {
    const skillIds = neededSkillRows.map(function getSkillId(row) {
      return row.skillId;
    });
    const skillPlaceholders = skillIds.map(function buildPlaceholder() {
      return "?";
    }).join(", ");

    const skillMatchedRows = await runQuery(
      `SELECT DISTINCT
         sp.user_id AS userId,
         sp.full_name AS fullName,
         d.name AS departmentName,
         sp.study_year AS studyYear,
         sp.availability
       FROM student_profiles sp
       JOIN users u ON u.id = sp.user_id
       JOIN departments d ON d.id = sp.department_id
       JOIN profile_skills ps ON ps.user_id = sp.user_id
       WHERE u.is_active = TRUE
         AND sp.is_visible = TRUE
         AND sp.user_id <> ?
         AND ps.skill_id IN (${skillPlaceholders})
         AND NOT EXISTS (
           SELECT 1 FROM blocked_users bu
           WHERE (bu.blocker_id = ? AND bu.blocked_id = sp.user_id)
              OR (bu.blocker_id = sp.user_id AND bu.blocked_id = ?)
         )
       ORDER BY sp.full_name ASC
       LIMIT 5`,
      [userId, ...skillIds, userId, userId]
    );

    for (const row of skillMatchedRows) {
      suggestions.push({
        ...row,
        matchReason: "Matches skills needed in your open opportunities"
      });
      selectedIds.add(row.userId);
    }
  }

  if (suggestions.length < 5 && userDepartmentId) {
    const remainingSlots = Math.max(1, Math.min(5, Math.trunc(5 - suggestions.length)));
    const excludedIds = Array.from(selectedIds);
    const excludedPlaceholders = excludedIds.map(function buildPlaceholder() {
      return "?";
    }).join(", ");

    const crossDeptRows = await runQuery(
      `SELECT
         sp.user_id AS userId,
         sp.full_name AS fullName,
         d.name AS departmentName,
         sp.study_year AS studyYear,
         sp.availability
       FROM student_profiles sp
       JOIN users u ON u.id = sp.user_id
       JOIN departments d ON d.id = sp.department_id
       WHERE u.is_active = TRUE
         AND sp.is_visible = TRUE
         AND sp.department_id <> ?
         AND sp.user_id NOT IN (${excludedPlaceholders})
         AND NOT EXISTS (
           SELECT 1 FROM blocked_users bu
           WHERE (bu.blocker_id = ? AND bu.blocked_id = sp.user_id)
              OR (bu.blocker_id = sp.user_id AND bu.blocked_id = ?)
         )
       ORDER BY sp.full_name ASC
       LIMIT ${remainingSlots}`,
      [userDepartmentId, ...excludedIds, userId, userId]
    );

    for (const row of crossDeptRows) {
      suggestions.push({
        ...row,
        matchReason: "Collaborator from another department"
      });
    }
  }

  return suggestions;
}

// Handle GET /api/dashboard/summary with real counts, upcoming opportunities, and suggested teammates.
async function getDashboardSummary(request, response, next) {
  try {
    const userId = request.user.id;

    const [
      connectionCountRows,
      teamCountRows,
      opportunityCountRows,
      unreadNotifRows,
      profileRows,
      skillCountRows,
      interestCountRows,
      upcomingOpportunities
    ] = await Promise.all([
      runQuery(
        `SELECT COUNT(*) AS count FROM connection_requests
         WHERE status = 'accepted' AND (sender_id = ? OR receiver_id = ?)`,
        [userId, userId]
      ),
      runQuery(
        "SELECT COUNT(*) AS count FROM team_members WHERE user_id = ? AND status = 'accepted'",
        [userId]
      ),
      runQuery("SELECT COUNT(*) AS count FROM opportunities WHERE status = 'open'"),
      runQuery(
        "SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = FALSE",
        [userId]
      ),
      runQuery(
        `SELECT full_name, department_id, study_year, bio, availability, github_url, portfolio_url
         FROM student_profiles
         WHERE user_id = ?
         LIMIT 1`,
        [userId]
      ),
      runQuery(
        "SELECT COUNT(*) AS count FROM profile_skills WHERE user_id = ?",
        [userId]
      ),
      runQuery(
        "SELECT COUNT(*) AS count FROM profile_interests WHERE user_id = ?",
        [userId]
      ),
      runQuery(
        `SELECT
           o.id,
           o.title,
           o.event_name AS eventName,
           DATE_FORMAT(o.deadline, '%Y-%m-%d') AS deadline,
           sp.full_name AS ownerName
         FROM opportunities o
         JOIN student_profiles sp ON sp.user_id = o.owner_id
         WHERE o.status = 'open' AND (o.deadline IS NULL OR o.deadline >= CURDATE())
         ORDER BY o.deadline ASC, o.created_at DESC
         LIMIT 4`
      )
    ]);

    const currentProfile = profileRows[0] || null;
    const completion = calculateProfileCompletion(
      currentProfile,
      skillCountRows[0].count,
      interestCountRows[0].count
    );

    const suggestedTeammates = await findSuggestedTeammates(
      userId,
      currentProfile ? currentProfile.department_id : null
    );

    return response.status(200).json({
      success: true,
      data: {
        counts: {
          connections: Number(connectionCountRows[0].count) || 0,
          teams: Number(teamCountRows[0].count) || 0,
          opportunities: Number(opportunityCountRows[0].count) || 0,
          profileCompletion: completion.percentage,
          unreadNotifications: Number(unreadNotifRows[0].count) || 0
        },
        profileCompletion: completion,
        upcomingOpportunities: upcomingOpportunities,
        suggestedTeammates: suggestedTeammates
      }
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getDashboardSummary
};
