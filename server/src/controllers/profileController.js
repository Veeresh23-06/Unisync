const { getEnvironmentSettings } = require("../configuration/environmentSettings");
const { runQuery, runInTransaction } = require("../configuration/databaseConnection");
const { ApplicationError } = require("../utilities/applicationError");
const { calculateProfileCompletion } = require("../utilities/profileCompletion");

// Escape SQL LIKE wildcard characters so user search input is treated as plain literal text.
function escapeLikeText(value) {
  return value.replace(/[\\%_]/g, "\\$&");
}

// Format a database profile row into a public-safe object without email or private account fields.
function formatPublicProfile(row, skills = [], interests = []) {
  return {
    userId: row.user_id,
    fullName: row.full_name,
    departmentId: row.department_id,
    departmentName: row.department_name,
    studyYear: row.study_year,
    bio: row.bio || "",
    availability: row.availability || "",
    githubUrl: row.github_url || "",
    portfolioUrl: row.portfolio_url || "",
    linkedinUrl: row.linkedin_url || "",
    linkedinVerified: Boolean(row.linkedin_verified),
    otherSocialUrl: row.other_social_url || "",
    avatarDataUrl: row.avatar_data_url || "",
    skills: skills,
    interests: interests
  };
}

// Fetch skills and interests for a list of user IDs and attach them to each formatted profile.
async function attachSkillsAndInterests(profileRows, includeVisibilityFlag = false) {
  if (profileRows.length === 0) {
    return [];
  }

  const userIds = profileRows.map(function getUserId(row) {
    return row.user_id;
  });
  const placeholders = userIds.map(function buildPlaceholder() {
    return "?";
  }).join(", ");

  const skillRows = await runQuery(
    `SELECT ps.user_id, s.id, s.name, ps.level
     FROM profile_skills ps
     JOIN skills s ON s.id = ps.skill_id
     WHERE ps.user_id IN (${placeholders})
     ORDER BY s.name ASC`,
    userIds
  );

  const interestRows = await runQuery(
    `SELECT pi.user_id, i.id, i.name
     FROM profile_interests pi
     JOIN interests i ON i.id = pi.interest_id
     WHERE pi.user_id IN (${placeholders})
     ORDER BY i.name ASC`,
    userIds
  );

  const skillsByUser = {};
  for (const row of skillRows) {
    if (!skillsByUser[row.user_id]) {
      skillsByUser[row.user_id] = [];
    }
    skillsByUser[row.user_id].push({
      id: row.id,
      name: row.name,
      level: row.level
    });
  }

  const interestsByUser = {};
  for (const row of interestRows) {
    if (!interestsByUser[row.user_id]) {
      interestsByUser[row.user_id] = [];
    }
    interestsByUser[row.user_id].push({
      id: row.id,
      name: row.name
    });
  }

  return profileRows.map(function mapProfile(row) {
    const formatted = formatPublicProfile(
      row,
      skillsByUser[row.user_id] || [],
      interestsByUser[row.user_id] || []
    );

    if (includeVisibilityFlag) {
      formatted.isVisible = Boolean(row.is_visible);
    }

    return formatted;
  });
}

// Build parameterized WHERE clauses and parameter list for GET /api/profiles.
function buildProfileSearchFilters(currentUserId, queryParams) {
  const conditions = [
    "u.is_active = TRUE",
    "sp.is_visible = TRUE",
    "sp.user_id <> ?",
    `NOT EXISTS (
       SELECT 1 FROM blocked_users bu
       WHERE (bu.blocker_id = ? AND bu.blocked_id = sp.user_id)
          OR (bu.blocker_id = sp.user_id AND bu.blocked_id = ?)
     )`
  ];
  const parameters = [currentUserId, currentUserId, currentUserId];

  if (queryParams.department) {
    const trimmedDepartment = queryParams.department.trim();
    if (/^\d+$/.test(trimmedDepartment)) {
      conditions.push("sp.department_id = ?");
      parameters.push(Number(trimmedDepartment));
    } else {
      conditions.push("d.name = ?");
      parameters.push(trimmedDepartment);
    }
  }

  if (queryParams.skill) {
    const likeSkill = "%" + escapeLikeText(queryParams.skill.trim()) + "%";
    conditions.push(
      `EXISTS (
         SELECT 1 FROM profile_skills ps
         JOIN skills s ON s.id = ps.skill_id
         WHERE ps.user_id = sp.user_id AND s.name LIKE ? ESCAPE '\\\\'
       )`
    );
    parameters.push(likeSkill);
  }

  if (queryParams.interest) {
    const likeInterest = "%" + escapeLikeText(queryParams.interest.trim()) + "%";
    conditions.push(
      `EXISTS (
         SELECT 1 FROM profile_interests pi
         JOIN interests i ON i.id = pi.interest_id
         WHERE pi.user_id = sp.user_id AND i.name LIKE ? ESCAPE '\\\\'
       )`
    );
    parameters.push(likeInterest);
  }

  if (queryParams.search) {
    const likeSearch = "%" + escapeLikeText(queryParams.search.trim()) + "%";
    conditions.push(
      `(sp.full_name LIKE ? ESCAPE '\\\\'
        OR sp.bio LIKE ? ESCAPE '\\\\'
        OR EXISTS (
          SELECT 1 FROM profile_skills ps2
          JOIN skills s2 ON s2.id = ps2.skill_id
          WHERE ps2.user_id = sp.user_id AND s2.name LIKE ? ESCAPE '\\\\'
        ))`
    );
    parameters.push(likeSearch, likeSearch, likeSearch);
  }

  return {
    whereClause: conditions.join(" AND "),
    parameters: parameters
  };
}

// Handle GET /api/profiles with filters, block/visibility exclusions, and pagination (max 20).
async function searchProfiles(request, response, next) {
  try {
    const page = Number(request.query.page) || 1;
    const limit = Math.min(20, Number(request.query.limit) || 12);
    const offset = (page - 1) * limit;

    const { whereClause, parameters } = buildProfileSearchFilters(
      request.user.id,
      request.query
    );

    const countRows = await runQuery(
      `SELECT COUNT(*) AS totalCount
       FROM student_profiles sp
       JOIN users u ON u.id = sp.user_id
       JOIN departments d ON d.id = sp.department_id
       WHERE ${whereClause}`,
      parameters
    );

    const totalCount = Number(countRows[0].totalCount) || 0;
    const totalPages = Math.max(1, Math.ceil(totalCount / limit));

    const profileRows = await runQuery(
      `SELECT
         sp.user_id,
         sp.full_name,
         sp.department_id,
         d.name AS department_name,
         sp.study_year,
         sp.bio,
         sp.availability,
         sp.github_url,
         sp.portfolio_url,
         sp.linkedin_url,
         sp.linkedin_verified,
         sp.other_social_url,
         sp.avatar_data_url
       FROM student_profiles sp
       JOIN users u ON u.id = sp.user_id
       JOIN departments d ON d.id = sp.department_id
       WHERE ${whereClause}
       ORDER BY sp.full_name ASC
       LIMIT ${Math.max(1, Math.min(20, Math.trunc(Number(limit))))} OFFSET ${Math.max(0, Math.trunc(Number(offset)))}`,
      parameters
    );

    const profiles = await attachSkillsAndInterests(profileRows, false);

    return response.status(200).json({
      success: true,
      data: {
        profiles: profiles,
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

// Handle GET /api/profiles/:id while respecting visibility and block rules.
async function getProfileById(request, response, next) {
  try {
    const targetUserId = Number(request.params.id);
    const isOwnProfile = targetUserId === request.user.id;

    let rows;

    if (isOwnProfile) {
      rows = await runQuery(
        `SELECT
           sp.user_id,
           sp.full_name,
           sp.department_id,
           d.name AS department_name,
           sp.study_year,
           sp.bio,
           sp.availability,
           sp.github_url,
           sp.portfolio_url,
           sp.linkedin_url,
           sp.linkedin_verified,
           sp.other_social_url,
           sp.avatar_data_url,
           sp.is_visible
         FROM student_profiles sp
         JOIN users u ON u.id = sp.user_id
         JOIN departments d ON d.id = sp.department_id
         WHERE sp.user_id = ? AND u.is_active = TRUE
         LIMIT 1`,
        [targetUserId]
      );
    } else {
      rows = await runQuery(
        `SELECT
           sp.user_id,
           sp.full_name,
           sp.department_id,
           d.name AS department_name,
           sp.study_year,
           sp.bio,
           sp.availability,
           sp.github_url,
           sp.portfolio_url,
           sp.linkedin_url,
           sp.linkedin_verified,
           sp.other_social_url,
           sp.avatar_data_url
         FROM student_profiles sp
         JOIN users u ON u.id = sp.user_id
         JOIN departments d ON d.id = sp.department_id
         WHERE sp.user_id = ?
           AND u.is_active = TRUE
           AND sp.is_visible = TRUE
           AND NOT EXISTS (
             SELECT 1 FROM blocked_users bu
             WHERE (bu.blocker_id = ? AND bu.blocked_id = sp.user_id)
                OR (bu.blocker_id = sp.user_id AND bu.blocked_id = ?)
           )
         LIMIT 1`,
        [targetUserId, request.user.id, request.user.id]
      );
    }

    if (rows.length === 0) {
      return next(new ApplicationError(404, "Student profile not found."));
    }

    const enriched = await attachSkillsAndInterests(rows, isOwnProfile);

    return response.status(200).json({
      success: true,
      data: {
        profile: enriched[0]
      }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle GET /api/me/profile so the signed-in student can load their own editable profile.
async function getMyProfile(request, response, next) {
  try {
    const rows = await runQuery(
      `SELECT
         sp.user_id,
         sp.full_name,
         sp.department_id,
         d.name AS department_name,
         sp.study_year,
         sp.bio,
         sp.availability,
         sp.github_url,
         sp.portfolio_url,
         sp.linkedin_url,
         sp.linkedin_verified,
         sp.other_social_url,
         sp.avatar_data_url,
         sp.is_visible
       FROM student_profiles sp
       JOIN departments d ON d.id = sp.department_id
       WHERE sp.user_id = ?
       LIMIT 1`,
      [request.user.id]
    );

    if (rows.length === 0) {
      return next(new ApplicationError(404, "Profile not found."));
    }

    const enriched = await attachSkillsAndInterests(rows, true);

    return response.status(200).json({
      success: true,
      data: {
        profile: enriched[0]
      }
    });
  } catch (error) {
    return next(error);
  }
}

// Resolve a department row inside a transaction by either departmentId or department name.
async function resolveDepartment(connection, departmentId, departmentName) {
  if (departmentId) {
    const [rows] = await connection.execute(
      "SELECT id, name FROM departments WHERE id = ? LIMIT 1",
      [departmentId]
    );
    return rows[0] || null;
  }

  const [rows] = await connection.execute(
    "SELECT id, name FROM departments WHERE name = ? LIMIT 1",
    [departmentName]
  );
  return rows[0] || null;
}

// Replace all profile_skills rows for the user inside the active database transaction.
async function replaceProfileSkills(connection, userId, skillsList) {
  await connection.execute("DELETE FROM profile_skills WHERE user_id = ?", [userId]);

  const seenSkillIds = new Set();

  for (const item of skillsList) {
    let skillId = null;
    let level = "intermediate";

    if (typeof item === "string") {
      const skillName = item.trim();
      await connection.execute("INSERT IGNORE INTO skills (name) VALUES (?)", [skillName]);
      const [skillRows] = await connection.execute(
        "SELECT id FROM skills WHERE name = ? LIMIT 1",
        [skillName]
      );
      skillId = skillRows[0] ? skillRows[0].id : null;
    } else {
      level = item.level || "intermediate";

      if (item.skillId) {
        const [skillRows] = await connection.execute(
          "SELECT id FROM skills WHERE id = ? LIMIT 1",
          [Number(item.skillId)]
        );
        if (skillRows.length === 0) {
          throw new ApplicationError(400, "One of the selected skills does not exist.");
        }
        skillId = skillRows[0].id;
      } else if (item.name) {
        const skillName = item.name.trim();
        await connection.execute("INSERT IGNORE INTO skills (name) VALUES (?)", [skillName]);
        const [skillRows] = await connection.execute(
          "SELECT id FROM skills WHERE name = ? LIMIT 1",
          [skillName]
        );
        skillId = skillRows[0] ? skillRows[0].id : null;
      }
    }

    if (skillId && !seenSkillIds.has(skillId)) {
      seenSkillIds.add(skillId);
      await connection.execute(
        "INSERT INTO profile_skills (user_id, skill_id, level) VALUES (?, ?, ?)",
        [userId, skillId, level]
      );
    }
  }
}

// Replace all profile_interests rows for the user inside the active database transaction.
async function replaceProfileInterests(connection, userId, interestsList) {
  await connection.execute("DELETE FROM profile_interests WHERE user_id = ?", [userId]);

  const seenInterestIds = new Set();

  for (const item of interestsList) {
    let interestId = null;

    if (typeof item === "string") {
      const interestName = item.trim();
      await connection.execute("INSERT IGNORE INTO interests (name) VALUES (?)", [
        interestName
      ]);
      const [interestRows] = await connection.execute(
        "SELECT id FROM interests WHERE name = ? LIMIT 1",
        [interestName]
      );
      interestId = interestRows[0] ? interestRows[0].id : null;
    } else if (item.interestId) {
      const [interestRows] = await connection.execute(
        "SELECT id FROM interests WHERE id = ? LIMIT 1",
        [Number(item.interestId)]
      );
      if (interestRows.length === 0) {
        throw new ApplicationError(400, "One of the selected interests does not exist.");
      }
      interestId = interestRows[0].id;
    } else if (item.name) {
      const interestName = item.name.trim();
      await connection.execute("INSERT IGNORE INTO interests (name) VALUES (?)", [
        interestName
      ]);
      const [interestRows] = await connection.execute(
        "SELECT id FROM interests WHERE name = ? LIMIT 1",
        [interestName]
      );
      interestId = interestRows[0] ? interestRows[0].id : null;
    }

    if (interestId && !seenInterestIds.has(interestId)) {
      seenInterestIds.add(interestId);
      await connection.execute(
        "INSERT INTO profile_interests (user_id, interest_id) VALUES (?, ?)",
        [userId, interestId]
      );
    }
  }
}

// Handle PUT /api/me/profile to update only the signed-in user's profile, skills, and interests.
async function updateMyProfile(request, response, next) {
  try {
    if (
      request.body.userId !== undefined &&
      Number(request.body.userId) !== request.user.id
    ) {
      return next(new ApplicationError(403, "You can only edit your own profile."));
    }

    const {
      fullName,
      departmentId,
      department,
      studyYear,
      bio,
      availability,
      githubUrl,
      portfolioUrl,
      linkedinUrl,
      otherSocialUrl,
      avatarDataUrl,
      isVisible,
      skills,
      interests
    } = request.body;

    await runInTransaction(async function applyProfileUpdate(connection) {
      const selectedDepartment = await resolveDepartment(
        connection,
        departmentId,
        department
      );

      if (!selectedDepartment) {
        throw new ApplicationError(400, "Selected department does not exist.");
      }

      const [existingRows] = await connection.execute(
        "SELECT is_visible FROM student_profiles WHERE user_id = ? LIMIT 1",
        [request.user.id]
      );

      if (existingRows.length === 0) {
        throw new ApplicationError(404, "Student profile not found.");
      }

      const nextVisibility =
        isVisible !== undefined ? Boolean(isVisible) : Boolean(existingRows[0].is_visible);

      await connection.execute(
        `UPDATE student_profiles
         SET full_name = ?,
             department_id = ?,
             study_year = ?,
             bio = ?,
             availability = ?,
             github_url = ?,
             portfolio_url = ?,
             linkedin_url = ?,
             other_social_url = ?,
             avatar_data_url = CASE WHEN ? = 1 THEN ? ELSE avatar_data_url END,
             is_visible = ?
         WHERE user_id = ?`,
        [
          fullName,
          selectedDepartment.id,
          studyYear,
          bio ? bio : null,
          availability ? availability : null,
          githubUrl ? githubUrl.trim() : null,
          portfolioUrl ? portfolioUrl.trim() : null,
          linkedinUrl ? linkedinUrl.trim() : null,
          otherSocialUrl ? otherSocialUrl.trim() : null,
          avatarDataUrl !== undefined ? 1 : 0,
          avatarDataUrl ? avatarDataUrl.trim() : null,
          nextVisibility,
          request.user.id
        ]
      );

      if (Array.isArray(skills)) {
        await replaceProfileSkills(connection, request.user.id, skills);
      }

      if (Array.isArray(interests)) {
        await replaceProfileInterests(connection, request.user.id, interests);
      }
    });

    return getMyProfile(request, response, next);
  } catch (error) {
    return next(error);
  }
}

// Reject attempts to edit another student's profile via PUT /api/profiles/:id.
function handleProfileUpdateById(request, response, next) {
  const targetUserId = Number(request.params.id);

  if (targetUserId !== request.user.id) {
    return next(new ApplicationError(403, "You can only edit your own profile."));
  }

  return updateMyProfile(request, response, next);
}

// Handle GET /api/me/profile-completion to calculate completion percentage for the dashboard ring.
async function getMyProfileCompletion(request, response, next) {
  try {
    const profileRows = await runQuery(
      `SELECT full_name, department_id, study_year, bio, availability, github_url, portfolio_url
       FROM student_profiles
       WHERE user_id = ?
       LIMIT 1`,
      [request.user.id]
    );

    const skillCountRows = await runQuery(
      "SELECT COUNT(*) AS count FROM profile_skills WHERE user_id = ?",
      [request.user.id]
    );

    const interestCountRows = await runQuery(
      "SELECT COUNT(*) AS count FROM profile_interests WHERE user_id = ?",
      [request.user.id]
    );

    const completion = calculateProfileCompletion(
      profileRows[0] || null,
      skillCountRows[0].count,
      interestCountRows[0].count
    );

    return response.status(200).json({
      success: true,
      data: completion
    });
  } catch (error) {
    return next(error);
  }
}

// Handle GET /api/skills to return all available skills for dropdowns and filter chips.
async function listSkills(request, response, next) {
  try {
    const skills = await runQuery("SELECT id, name FROM skills ORDER BY name ASC");
    return response.status(200).json({
      success: true,
      data: { skills: skills }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle GET /api/departments to return all campus departments for dropdowns and filters.
async function listDepartments(request, response, next) {
  try {
    const departments = await runQuery(
      "SELECT id, name FROM departments ORDER BY name ASC"
    );
    return response.status(200).json({
      success: true,
      data: { departments: departments }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle GET /api/interests to return all available interests for profile chips and filters.
async function listInterests(request, response, next) {
  try {
    const interests = await runQuery("SELECT id, name FROM interests ORDER BY name ASC");
    return response.status(200).json({
      success: true,
      data: { interests: interests }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle PATCH /api/me/visibility so the signed-in student can show or hide their profile.
async function updateMyVisibility(request, response, next) {
  try {
    const isVisible = Boolean(request.body.isVisible);

    await runQuery(
      "UPDATE student_profiles SET is_visible = ? WHERE user_id = ?",
      [isVisible, request.user.id]
    );

    return response.status(200).json({
      success: true,
      data: {
        isVisible: isVisible
      }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle DELETE /api/me/account to delete the signed-in user's account and cascaded records.
async function deleteMyAccount(request, response, next) {
  try {
    const settings = getEnvironmentSettings();
    const result = await runQuery("DELETE FROM users WHERE id = ?", [request.user.id]);

    if (result.affectedRows === 0) {
      return next(new ApplicationError(404, "User account not found."));
    }

    response.clearCookie(settings.authCookieName, {
      httpOnly: true,
      sameSite: "lax",
      secure: settings.isProduction,
      path: "/"
    });

    return response.status(200).json({
      success: true,
      data: {
        message: "Account deleted successfully."
      }
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  searchProfiles,
  getProfileById,
  getMyProfile,
  updateMyProfile,
  handleProfileUpdateById,
  getMyProfileCompletion,
  updateMyVisibility,
  deleteMyAccount,
  listSkills,
  listDepartments,
  listInterests
};

