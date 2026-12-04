const { runQuery, runInTransaction } = require("../configuration/databaseConnection");
const { ApplicationError } = require("../utilities/applicationError");
const { createNotification, getDisplayName } = require("../utilities/notificationHelper");

const MAX_TEAM_SIZE = 6;

// Build role coverage summary comparing needed opportunity roles against accepted team members.
function buildRoleCoverage(opportunityRoles, acceptedMembers) {
  const acceptedRoleNames = acceptedMembers.map(function mapRole(member) {
    return member.roleName.toLowerCase();
  });

  return opportunityRoles.map(function checkRoleCoverage(neededRole) {
    const isFilled = acceptedRoleNames.some(function matchesRole(memberRole) {
      return (
        memberRole === neededRole.roleName.toLowerCase() ||
        memberRole.includes(neededRole.roleName.toLowerCase()) ||
        neededRole.roleName.toLowerCase().includes(memberRole)
      );
    });

    return {
      roleName: neededRole.roleName,
      requiredSkillName: neededRole.requiredSkillName || null,
      isFilled: isFilled
    };
  });
}

// Handle POST /api/teams to create a team and add the creator as accepted team leader.
async function createTeam(request, response, next) {
  try {
    const creatorId = request.user.id;
    const { name, tagline, opportunityId, leaderRoleName } = request.body;
    const leaderRole = leaderRoleName ? leaderRoleName.trim() : "Team Lead";

    if (opportunityId) {
      const oppRows = await runQuery(
        "SELECT id FROM opportunities WHERE id = ? LIMIT 1",
        [opportunityId]
      );
      if (oppRows.length === 0) {
        return next(new ApplicationError(404, "Linked opportunity was not found."));
      }
    }

    const teamId = await runInTransaction(async function insertTeamAndLeader(connection) {
      const [teamResult] = await connection.execute(
        `INSERT INTO teams (opportunity_id, name, tagline, created_by)
         VALUES (?, ?, ?, ?)`,
        [opportunityId || null, name, tagline || null, creatorId]
      );

      const newTeamId = teamResult.insertId;

      await connection.execute(
        `INSERT INTO team_members (team_id, user_id, role_name, status)
         VALUES (?, ?, ?, 'accepted')`,
        [newTeamId, creatorId, leaderRole]
      );

      return newTeamId;
    });

    request.params.id = String(teamId);
    return getTeamDetails(request, response, next, 201);
  } catch (error) {
    return next(error);
  }
}

// Handle GET /api/teams/mine to list the user's accepted teams and pending invitations.
async function listMyTeams(request, response, next) {
  try {
    const userId = request.user.id;

    const teams = await runQuery(
      `SELECT
         t.id,
         t.name,
         t.tagline,
         t.opportunity_id AS opportunityId,
         o.title AS opportunityTitle,
         t.created_by AS createdBy,
         tm.role_name AS myRole,
         t.created_at AS createdAt,
         (
           SELECT COUNT(*) FROM team_members tm2
           WHERE tm2.team_id = t.id AND tm2.status = 'accepted'
         ) AS memberCount
       FROM team_members tm
       JOIN teams t ON t.id = tm.team_id
       LEFT JOIN opportunities o ON o.id = t.opportunity_id
       WHERE tm.user_id = ? AND tm.status = 'accepted'
       ORDER BY t.created_at DESC`,
      [userId]
    );

    const pendingInvitations = await runQuery(
      `SELECT
         t.id AS invitationId,
         t.id AS teamId,
         t.name AS teamName,
         t.tagline,
         o.title AS opportunityTitle,
         tm.role_name AS roleName,
         sp.full_name AS invitedByName,
         tm.status
       FROM team_members tm
       JOIN teams t ON t.id = tm.team_id
       JOIN student_profiles sp ON sp.user_id = t.created_by
       LEFT JOIN opportunities o ON o.id = t.opportunity_id
       WHERE tm.user_id = ? AND tm.status = 'invited'
       ORDER BY t.created_at DESC`,
      [userId]
    );

    return response.status(200).json({
      success: true,
      data: {
        teams: teams,
        pendingInvitations: pendingInvitations
      }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle GET /api/teams/:id for team members only, returning roster and role coverage.
async function getTeamDetails(request, response, next, statusCode = 200) {
  try {
    const teamId = Number(request.params.id);
    const userId = request.user.id;

    const teamRows = await runQuery(
      `SELECT
         t.id,
         t.opportunity_id AS opportunityId,
         o.title AS opportunityTitle,
         o.event_name AS eventName,
         DATE_FORMAT(o.deadline, '%Y-%m-%d') AS deadline,
         t.name,
         t.tagline,
         t.created_by AS createdBy,
         t.created_at AS createdAt
       FROM teams t
       LEFT JOIN opportunities o ON o.id = t.opportunity_id
       WHERE t.id = ?
       LIMIT 1`,
      [teamId]
    );

    if (teamRows.length === 0) {
      return next(new ApplicationError(404, "Team not found."));
    }

    const team = teamRows[0];

    const membershipRows = await runQuery(
      "SELECT status FROM team_members WHERE team_id = ? AND user_id = ? LIMIT 1",
      [teamId, userId]
    );

    const isAcceptedMember =
      membershipRows.length > 0 && membershipRows[0].status === "accepted";

    if (!isAcceptedMember && team.createdBy !== userId) {
      return next(
        new ApplicationError(403, "Only team members can view this team's details.")
      );
    }

    const members = await runQuery(
      `SELECT
         tm.user_id AS userId,
         sp.full_name AS fullName,
         d.name AS departmentName,
         sp.study_year AS studyYear,
         tm.role_name AS roleName,
         tm.status,
         (tm.user_id = ?) AS isLeader
       FROM team_members tm
       JOIN student_profiles sp ON sp.user_id = tm.user_id
       JOIN departments d ON d.id = sp.department_id
       WHERE tm.team_id = ?
       ORDER BY FIELD(tm.status, 'accepted', 'invited', 'declined'), sp.full_name ASC`,
      [team.createdBy, teamId]
    );

    let roleCoverage = [];
    if (team.opportunityId) {
      const neededRoles = await runQuery(
        `SELECT r.role_name AS roleName, s.name AS requiredSkillName
         FROM opportunity_roles r
         LEFT JOIN skills s ON s.id = r.required_skill_id
         WHERE r.opportunity_id = ?
         ORDER BY r.id ASC`,
        [team.opportunityId]
      );

      const acceptedMembers = members.filter(function onlyAccepted(member) {
        return member.status === "accepted";
      });
      roleCoverage = buildRoleCoverage(neededRoles, acceptedMembers);
    }

    return response.status(statusCode).json({
      success: true,
      data: {
        team: {
          ...team,
          maxTeamSize: MAX_TEAM_SIZE,
          members: members.map(function formatMember(member) {
            return {
              ...member,
              isLeader: Boolean(member.isLeader)
            };
          }),
          roleCoverage: roleCoverage
        }
      }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle POST /api/teams/:id/invitations (team owner only, no duplicates, max 6 members).
async function inviteTeammate(request, response, next) {
  try {
    const teamId = Number(request.params.id);
    const inviterId = request.user.id;
    const targetUserId = Number(request.body.userId);
    const roleName = request.body.roleName.trim();

    const teamRows = await runQuery(
      "SELECT id, name, created_by FROM teams WHERE id = ? LIMIT 1",
      [teamId]
    );

    if (teamRows.length === 0) {
      return next(new ApplicationError(404, "Team not found."));
    }

    const team = teamRows[0];

    if (team.created_by !== inviterId) {
      return next(
        new ApplicationError(403, "Only the team owner can invite teammates.")
      );
    }

    if (targetUserId === inviterId) {
      return next(new ApplicationError(400, "You are already the leader of this team."));
    }

    const targetUsers = await runQuery(
      "SELECT id FROM users WHERE id = ? AND is_active = TRUE LIMIT 1",
      [targetUserId]
    );

    if (targetUsers.length === 0) {
      return next(new ApplicationError(404, "Student to invite was not found."));
    }

    const blockRows = await runQuery(
      `SELECT 1 FROM blocked_users
       WHERE (blocker_id = ? AND blocked_id = ?)
          OR (blocker_id = ? AND blocked_id = ?)
       LIMIT 1`,
      [inviterId, targetUserId, targetUserId, inviterId]
    );

    if (blockRows.length > 0) {
      return next(new ApplicationError(403, "Cannot invite this user to the team."));
    }

    const existingMemberRows = await runQuery(
      "SELECT status FROM team_members WHERE team_id = ? AND user_id = ? LIMIT 1",
      [teamId, targetUserId]
    );

    if (existingMemberRows.length > 0) {
      return next(
        new ApplicationError(
          409,
          "This student has already been invited or is already on the team."
        )
      );
    }

    const sizeRows = await runQuery(
      `SELECT COUNT(*) AS activeCount
       FROM team_members
       WHERE team_id = ? AND status IN ('accepted', 'invited')`,
      [teamId]
    );

    if (Number(sizeRows[0].activeCount) >= MAX_TEAM_SIZE) {
      return next(
        new ApplicationError(
          400,
          "Team size limit of 6 members (including pending invitations) has been reached."
        )
      );
    }

    await runInTransaction(async function insertInvitationAndNotify(connection) {
      await connection.execute(
        `INSERT INTO team_members (team_id, user_id, role_name, status)
         VALUES (?, ?, ?, 'invited')`,
        [teamId, targetUserId, roleName]
      );

      const inviterName = await getDisplayName(connection, inviterId);
      await createNotification(
        connection,
        targetUserId,
        "team_invitation",
        inviterName + " invited you to join " + team.name + " as " + roleName + "."
      );
    });

    return response.status(201).json({
      success: true,
      data: {
        invitation: {
          teamId: teamId,
          userId: targetUserId,
          roleName: roleName,
          status: "invited"
        }
      }
    });
  } catch (error) {
    if (error && error.code === "ER_DUP_ENTRY") {
      return next(
        new ApplicationError(
          409,
          "This student has already been invited or is already on the team."
        )
      );
    }

    return next(error);
  }
}

// Handle PATCH /api/invitations/:id so only the invited user can accept or decline while pending.
async function respondToTeamInvitation(request, response, next) {
  try {
    const teamId = Number(request.params.id);
    const currentUserId = request.user.id;
    const nextStatus = request.body.status;

    if (
      request.body.userId !== undefined &&
      Number(request.body.userId) !== currentUserId
    ) {
      return next(
        new ApplicationError(403, "You cannot respond to another student's invitation.")
      );
    }

    const teamRows = await runQuery(
      "SELECT id, name, created_by FROM teams WHERE id = ? LIMIT 1",
      [teamId]
    );

    if (teamRows.length === 0) {
      return next(new ApplicationError(404, "Team invitation not found."));
    }

    const team = teamRows[0];

    const invitationRows = await runQuery(
      "SELECT team_id, user_id, role_name, status FROM team_members WHERE team_id = ? AND user_id = ? LIMIT 1",
      [teamId, currentUserId]
    );

    if (invitationRows.length === 0) {
      return next(
        new ApplicationError(
          403,
          "You are not authorized to respond to this team invitation."
        )
      );
    }

    const invitation = invitationRows[0];

    if (invitation.status !== "invited") {
      return next(
        new ApplicationError(409, "This team invitation has already been responded to.")
      );
    }

    await runInTransaction(async function updateInvitationAndNotify(connection) {
      if (nextStatus === "accepted") {
        const [countRows] = await connection.execute(
          "SELECT COUNT(*) AS acceptedCount FROM team_members WHERE team_id = ? AND status = 'accepted'",
          [teamId]
        );
        if (Number(countRows[0].acceptedCount) >= MAX_TEAM_SIZE) {
          throw new ApplicationError(400, "This team already has the maximum of 6 members.");
        }
      }

      await connection.execute(
        "UPDATE team_members SET status = ? WHERE team_id = ? AND user_id = ?",
        [nextStatus, teamId, currentUserId]
      );

      const responderName = await getDisplayName(connection, currentUserId);
      await createNotification(
        connection,
        team.created_by,
        "team_invitation_response",
        responderName + " " + nextStatus + " your invitation to join " + team.name + "."
      );
    });

    return response.status(200).json({
      success: true,
      data: {
        invitation: {
          teamId: teamId,
          userId: currentUserId,
          roleName: invitation.role_name,
          status: nextStatus
        }
      }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle DELETE /api/teams/:id/leave so an accepted non-leader member can leave a team.
async function leaveTeam(request, response, next) {
  try {
    const teamId = Number(request.params.id);
    const userId = request.user.id;

    const teamRows = await runQuery(
      "SELECT id, created_by FROM teams WHERE id = ? LIMIT 1",
      [teamId]
    );

    if (teamRows.length === 0) {
      return next(new ApplicationError(404, "Team not found."));
    }

    if (teamRows[0].created_by === userId) {
      return next(
        new ApplicationError(400, "The team owner cannot leave their own team.")
      );
    }

    const result = await runQuery(
      "DELETE FROM team_members WHERE team_id = ? AND user_id = ? AND status = 'accepted'",
      [teamId, userId]
    );

    if (result.affectedRows === 0) {
      return next(new ApplicationError(404, "You are not an active member of this team."));
    }

    return response.status(200).json({
      success: true,
      data: {
        message: "You have left the team."
      }
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createTeam,
  listMyTeams,
  getTeamDetails,
  inviteTeammate,
  respondToTeamInvitation,
  leaveTeam
};

