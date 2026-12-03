const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { getEnvironmentSettings } = require("../configuration/environmentSettings");
const { runQuery, runInTransaction } = require("../configuration/databaseConnection");
const { ApplicationError } = require("../utilities/applicationError");

const BCRYPT_SALT_ROUNDS = 12;
const DEFAULT_COOKIE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

// Convert a simple JWT expiry string like "1d" or "12h" into milliseconds for the auth cookie.
function calculateCookieMaxAgeMs(expiresInValue) {
  if (typeof expiresInValue !== "string") {
    return DEFAULT_COOKIE_MAX_AGE_MS;
  }

  const trimmed = expiresInValue.trim();
  const match = /^(\d+)([smhd])$/.exec(trimmed);

  if (!match) {
    return DEFAULT_COOKIE_MAX_AGE_MS;
  }

  const amount = Number(match[1]);
  const unit = match[2];
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000
  };

  return amount * multipliers[unit];
}

// Build consistent cookie options for setting and clearing the httpOnly session cookie.
function buildAuthCookieOptions(settings) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: settings.isProduction,
    path: "/",
    maxAge: calculateCookieMaxAgeMs(settings.jwtExpiresIn)
  };
}

// Look up a valid department row either by numeric ID or by exact department name.
async function findDepartment(connection, departmentId, departmentName) {
  if (departmentId) {
    const [rowsById] = await connection.execute(
      "SELECT id, name FROM departments WHERE id = ? LIMIT 1",
      [departmentId]
    );
    return rowsById[0] || null;
  }

  const [rowsByName] = await connection.execute(
    "SELECT id, name FROM departments WHERE name = ? LIMIT 1",
    [departmentName]
  );
  return rowsByName[0] || null;
}

// Build a clean user response object that never includes password_hash.
function formatUserSummary(row) {
  return {
    id: row.id,
    email: row.email,
    role: row.role,
    fullName: row.full_name || null,
    departmentId: row.department_id || null,
    departmentName: row.department_name || null,
    studyYear: row.study_year || null
  };
}

// Handle POST /api/auth/register by creating a user and empty student profile in one transaction.
async function registerStudent(request, response, next) {
  try {
    const { email, password, fullName, departmentId, department, studyYear } = request.body;

    const existingUsers = await runQuery(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [email]
    );

    if (existingUsers.length > 0) {
      return next(new ApplicationError(409, "An account with this email already exists."));
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    const createdUser = await runInTransaction(async function createUserAndProfile(connection) {
      const selectedDepartment = await findDepartment(connection, departmentId, department);

      if (!selectedDepartment) {
        throw new ApplicationError(400, "Selected department does not exist.");
      }

      const [userResult] = await connection.execute(
        "INSERT INTO users (email, password_hash, role, is_active) VALUES (?, ?, 'student', TRUE)",
        [email, passwordHash]
      );

      const newUserId = userResult.insertId;

      await connection.execute(
        "INSERT INTO student_profiles (user_id, full_name, department_id, study_year, is_visible) VALUES (?, ?, ?, ?, TRUE)",
        [newUserId, fullName, selectedDepartment.id, studyYear]
      );

      return {
        id: newUserId,
        email: email,
        role: "student",
        fullName: fullName,
        departmentId: selectedDepartment.id,
        departmentName: selectedDepartment.name,
        studyYear: studyYear
      };
    });

    return response.status(201).json({
      success: true,
      data: {
        user: createdUser
      }
    });
  } catch (error) {
    if (error && error.code === "ER_DUP_ENTRY") {
      return next(new ApplicationError(409, "An account with this email already exists."));
    }

    return next(error);
  }
}

// Handle POST /api/auth/login by verifying credentials and setting an httpOnly JWT cookie.
async function loginUser(request, response, next) {
  try {
    const { email, password } = request.body;
    const settings = getEnvironmentSettings();

    const rows = await runQuery(
      `SELECT
         u.id,
         u.email,
         u.password_hash,
         u.role,
         u.is_active,
         sp.full_name,
         sp.department_id,
         sp.study_year,
         d.name AS department_name
       FROM users u
       LEFT JOIN student_profiles sp ON sp.user_id = u.id
       LEFT JOIN departments d ON d.id = sp.department_id
       WHERE u.email = ?
       LIMIT 1`,
      [email]
    );

    if (rows.length === 0 || !rows[0].is_active) {
      return next(new ApplicationError(401, "Invalid email or password"));
    }

    const userRow = rows[0];
    const passwordMatches = await bcrypt.compare(password, userRow.password_hash);

    if (!passwordMatches) {
      return next(new ApplicationError(401, "Invalid email or password"));
    }

    const token = jwt.sign(
      { userId: userRow.id, role: userRow.role },
      settings.jwtSecret,
      { expiresIn: settings.jwtExpiresIn }
    );

    response.cookie(settings.authCookieName, token, buildAuthCookieOptions(settings));

    return response.status(200).json({
      success: true,
      data: {
        user: formatUserSummary(userRow)
      }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle POST /api/auth/logout by clearing the authentication cookie.
function logoutUser(request, response) {
  const settings = getEnvironmentSettings();
  const cookieOptions = buildAuthCookieOptions(settings);

  response.clearCookie(settings.authCookieName, {
    httpOnly: cookieOptions.httpOnly,
    sameSite: cookieOptions.sameSite,
    secure: cookieOptions.secure,
    path: cookieOptions.path
  });

  return response.status(200).json({
    success: true,
    data: {
      message: "Logged out successfully."
    }
  });
}

// Handle GET /api/auth/me by returning the currently signed-in user without password_hash.
async function getCurrentUser(request, response, next) {
  try {
    const rows = await runQuery(
      `SELECT
         u.id,
         u.email,
         u.role,
         sp.full_name,
         sp.department_id,
         sp.study_year,
         d.name AS department_name
       FROM users u
       LEFT JOIN student_profiles sp ON sp.user_id = u.id
       LEFT JOIN departments d ON d.id = sp.department_id
       WHERE u.id = ?
       LIMIT 1`,
      [request.user.id]
    );

    if (rows.length === 0) {
      return next(new ApplicationError(404, "User account not found."));
    }

    return response.status(200).json({
      success: true,
      data: {
        user: formatUserSummary(rows[0])
      }
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  registerStudent,
  loginUser,
  logoutUser,
  getCurrentUser
};
