const { runQuery, runInTransaction } = require("../configuration/databaseConnection");
const { ApplicationError } = require("../utilities/applicationError");

// Escape SQL LIKE wildcard characters so keyword searches are treated as literal text.
function escapeLikeText(value) {
  return value.replace(/[\\%_]/g, "\\$&");
}

// Resolve a skill ID for an opportunity role if either requiredSkillId or requiredSkillName was sent.
async function resolveRoleSkillId(connection, roleItem) {
  if (roleItem.requiredSkillId) {
    const [rows] = await connection.execute(
      "SELECT id FROM skills WHERE id = ? LIMIT 1",
      [Number(roleItem.requiredSkillId)]
    );
    if (rows.length === 0) {
      throw new ApplicationError(400, "Selected requiredSkillId does not exist.");
    }
    return rows[0].id;
  }

  if (roleItem.requiredSkillName && roleItem.requiredSkillName.trim().length > 0) {
    const skillName = roleItem.requiredSkillName.trim();
    await connection.execute("INSERT IGNORE INTO skills (name) VALUES (?)", [skillName]);
    const [rows] = await connection.execute(
      "SELECT id FROM skills WHERE name = ? LIMIT 1",
      [skillName]
    );
    return rows[0] ? rows[0].id : null;
  }

  return null;
}

// Replace opportunity_roles rows for one opportunity inside an active transaction.
async function replaceOpportunityRoles(connection, opportunityId, rolesList) {
  await connection.execute("DELETE FROM opportunity_roles WHERE opportunity_id = ?", [
    opportunityId
  ]);

  for (const roleItem of rolesList) {
    const skillId = await resolveRoleSkillId(connection, roleItem);
    await connection.execute(
      `INSERT INTO opportunity_roles (opportunity_id, role_name, required_skill_id)
       VALUES (?, ?, ?)`,
      [opportunityId, roleItem.roleName.trim(), skillId]
    );
  }
}

// Fetch roles for a list of opportunity IDs and group them by opportunity ID.
async function fetchRolesByOpportunityIds(opportunityIds) {
  if (opportunityIds.length === 0) {
    return {};
  }

  const placeholders = opportunityIds.map(function buildPlaceholder() {
    return "?";
  }).join(", ");

  const roleRows = await runQuery(
    `SELECT
       r.id,
       r.opportunity_id AS opportunityId,
       r.role_name AS roleName,
       r.required_skill_id AS requiredSkillId,
       s.name AS requiredSkillName
     FROM opportunity_roles r
     LEFT JOIN skills s ON s.id = r.required_skill_id
     WHERE r.opportunity_id IN (${placeholders})
     ORDER BY r.id ASC`,
    opportunityIds
  );

  const grouped = {};
  for (const row of roleRows) {
    if (!grouped[row.opportunityId]) {
      grouped[row.opportunityId] = [];
    }
    grouped[row.opportunityId].push({
      id: row.id,
      roleName: row.roleName,
      requiredSkillId: row.requiredSkillId,
      requiredSkillName: row.requiredSkillName || null
    });
  }

  return grouped;
}

// Handle POST /api/opportunities with owner recorded strictly from the login token.
async function createOpportunity(request, response, next) {
  try {
    const ownerId = request.user.id;
    const { title, description, eventName, externalUrl, deadline, roles } = request.body;

    const opportunityId = await runInTransaction(async function insertOpportunity(
      connection
    ) {
      const [result] = await connection.execute(
        `INSERT INTO opportunities (owner_id, title, description, event_name, external_url, deadline, status)
         VALUES (?, ?, ?, ?, ?, ?, 'open')`,
        [
          ownerId,
          title,
          description,
          eventName ? eventName : null,
          externalUrl ? externalUrl.trim() : null,
          deadline.trim()
        ]
      );

      const newOpportunityId = result.insertId;

      if (Array.isArray(roles) && roles.length > 0) {
        await replaceOpportunityRoles(connection, newOpportunityId, roles);
      }

      return newOpportunityId;
    });

    request.params.id = String(opportunityId);
    return getOpportunityById(request, response, next, 201);
  } catch (error) {
    return next(error);
  }
}

// Handle GET /api/opportunities with pagination and status/keyword filters.
async function listOpportunities(request, response, next) {
  try {
    const page = Number(request.query.page) || 1;
    const limit = Math.min(20, Number(request.query.limit) || 10);
    const offset = (page - 1) * limit;

    const conditions = ["u.is_active = TRUE"];
    const parameters = [];

    if (request.query.status) {
      conditions.push("o.status = ?");
      parameters.push(request.query.status);
    }

    if (request.query.keyword) {
      const likeKeyword = "%" + escapeLikeText(request.query.keyword.trim()) + "%";
      conditions.push(
        `(o.title LIKE ? ESCAPE '\\\\'
          OR o.description LIKE ? ESCAPE '\\\\'
          OR o.event_name LIKE ? ESCAPE '\\\\')`
      );
      parameters.push(likeKeyword, likeKeyword, likeKeyword);
    }

    const whereClause = conditions.join(" AND ");

    const countRows = await runQuery(
      `SELECT COUNT(*) AS totalCount
       FROM opportunities o
       JOIN users u ON u.id = o.owner_id
       WHERE ${whereClause}`,
      parameters
    );

    const totalCount = Number(countRows[0].totalCount) || 0;
    const totalPages = Math.max(1, Math.ceil(totalCount / limit));

    const rows = await runQuery(
      `SELECT
         o.id,
         o.owner_id AS ownerId,
         sp.full_name AS ownerName,
         d.name AS ownerDepartment,
         o.title,
         o.description,
         o.event_name AS eventName,
         o.external_url AS externalUrl,
         DATE_FORMAT(o.deadline, '%Y-%m-%d') AS deadline,
         o.status,
         o.created_at AS createdAt
       FROM opportunities o
       JOIN users u ON u.id = o.owner_id
       JOIN student_profiles sp ON sp.user_id = o.owner_id
       JOIN departments d ON d.id = sp.department_id
       WHERE ${whereClause}
       ORDER BY o.status ASC, o.deadline ASC, o.created_at DESC
       LIMIT ${Math.max(1, Math.min(20, Math.trunc(Number(limit))))} OFFSET ${Math.max(0, Math.trunc(Number(offset)))}`,
      parameters
    );

    const opportunityIds = rows.map(function getOppId(row) {
      return row.id;
    });
    const rolesByOpp = await fetchRolesByOpportunityIds(opportunityIds);

    const opportunities = rows.map(function attachRoles(row) {
      return {
        ...row,
        roles: rolesByOpp[row.id] || []
      };
    });

    return response.status(200).json({
      success: true,
      data: {
        opportunities: opportunities,
        pagination: {
          page: page,
          limit: limit,
          totalCount: totalCount,
          totalPages: totalPages
        }
      }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle GET /api/opportunities/:id to return full details, roles, and linked teams.
async function getOpportunityById(request, response, next, statusCode = 200) {
  try {
    const opportunityId = Number(request.params.id);

    const rows = await runQuery(
      `SELECT
         o.id,
         o.owner_id AS ownerId,
         sp.full_name AS ownerName,
         d.name AS ownerDepartment,
         sp.study_year AS ownerStudyYear,
         o.title,
         o.description,
         o.event_name AS eventName,
         o.external_url AS externalUrl,
         DATE_FORMAT(o.deadline, '%Y-%m-%d') AS deadline,
         o.status,
         o.created_at AS createdAt
       FROM opportunities o
       JOIN users u ON u.id = o.owner_id
       JOIN student_profiles sp ON sp.user_id = o.owner_id
       JOIN departments d ON d.id = sp.department_id
       WHERE o.id = ? AND u.is_active = TRUE
       LIMIT 1`,
      [opportunityId]
    );

    if (rows.length === 0) {
      return next(new ApplicationError(404, "Opportunity not found."));
    }

    const rolesByOpp = await fetchRolesByOpportunityIds([opportunityId]);

    const linkedTeams = await runQuery(
      `SELECT
         t.id,
         t.name,
         t.tagline,
         t.created_by AS createdBy,
         COUNT(tm.user_id) AS memberCount
       FROM teams t
       LEFT JOIN team_members tm ON tm.team_id = t.id AND tm.status = 'accepted'
       WHERE t.opportunity_id = ?
       GROUP BY t.id, t.name, t.tagline, t.created_by
       ORDER BY t.created_at DESC`,
      [opportunityId]
    );

    return response.status(statusCode).json({
      success: true,
      data: {
        opportunity: {
          ...rows[0],
          roles: rolesByOpp[opportunityId] || [],
          teams: linkedTeams
        }
      }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle PATCH /api/opportunities/:id so only the owner can edit or close an opportunity.
async function updateOpportunity(request, response, next) {
  try {
    const opportunityId = Number(request.params.id);

    const existingRows = await runQuery(
      `SELECT id, owner_id, title, description, event_name,
              DATE_FORMAT(deadline, '%Y-%m-%d') AS deadline, status
       FROM opportunities
       WHERE id = ?
       LIMIT 1`,
      [opportunityId]
    );

    if (existingRows.length === 0) {
      return next(new ApplicationError(404, "Opportunity not found."));
    }

    const existing = existingRows[0];

    if (existing.owner_id !== request.user.id) {
      return next(
        new ApplicationError(403, "Only the opportunity owner can update this listing.")
      );
    }

    const nextTitle = request.body.title !== undefined ? request.body.title : existing.title;
    const nextDescription =
      request.body.description !== undefined
        ? request.body.description
        : existing.description;
    const nextEventName =
      request.body.eventName !== undefined
        ? request.body.eventName || null
        : existing.event_name;
    const nextDeadline =
      request.body.deadline !== undefined ? request.body.deadline.trim() : existing.deadline;
    const nextStatus =
      request.body.status !== undefined ? request.body.status : existing.status;

    await runInTransaction(async function applyOpportunityUpdate(connection) {
      await connection.execute(
        `UPDATE opportunities
         SET title = ?, description = ?, event_name = ?, deadline = ?, status = ?
         WHERE id = ?`,
        [nextTitle, nextDescription, nextEventName, nextDeadline, nextStatus, opportunityId]
      );

      if (Array.isArray(request.body.roles)) {
        await replaceOpportunityRoles(connection, opportunityId, request.body.roles);
      }
    });

    return getOpportunityById(request, response, next, 200);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createOpportunity,
  listOpportunities,
  getOpportunityById,
  updateOpportunity
};

