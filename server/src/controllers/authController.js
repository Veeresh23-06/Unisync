const crypto = require("crypto");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { getEnvironmentSettings } = require("../configuration/environmentSettings");
const { runQuery, runInTransaction } = require("../configuration/databaseConnection");
const { ApplicationError } = require("../utilities/applicationError");
const { extractCookieValue } = require("../middleware/requireLogin");

const BCRYPT_SALT_ROUNDS = 12;
const DEFAULT_COOKIE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const LINKEDIN_STATE_COOKIE = "unisyncLinkedinState";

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
    studyYear: row.study_year || null,
    avatarDataUrl: row.avatar_data_url || ""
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
         sp.avatar_data_url,
         d.name AS department_name
       FROM users u
       LEFT JOIN student_profiles sp ON sp.user_id = u.id
       LEFT JOIN departments d ON d.id = sp.department_id
       WHERE u.email = ?
       LIMIT 1`,
      [email]
    );

    if (rows.length === 0) {
      return next(
        new ApplicationError(
          404,
          "No account found on this email. Please create an account."
        )
      );
    }

    if (!rows[0].is_active) {
      return next(new ApplicationError(403, "This account is inactive."));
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
         sp.avatar_data_url,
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

// Handle GET /api/auth/linkedin/status so the client knows whether LinkedIn OAuth is configured.
function getLinkedInStatus(request, response) {
  const settings = getEnvironmentSettings();
  const configured = Boolean(
    settings.linkedinClientId && settings.linkedinClientSecret
  );

  return response.status(200).json({
    success: true,
    data: {
      configured: configured
    }
  });
}

// Handle GET /api/auth/linkedin by redirecting to LinkedIn's OpenID Connect authorization page.
function startLinkedInLogin(request, response) {
  const settings = getEnvironmentSettings();

  if (!settings.linkedinClientId || !settings.linkedinClientSecret) {
    const fallbackUrl =
      settings.clientOrigin +
      "/pages/login.html?oauthError=" +
      encodeURIComponent(
        "LinkedIn Sign-In is not configured yet. Set LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET in server/.env."
      );
    return response.redirect(302, fallbackUrl);
  }

  const stateToken = crypto.randomBytes(24).toString("hex");
  const signedState = jwt.sign({ state: stateToken }, settings.jwtSecret, {
    expiresIn: "10m"
  });

  response.cookie(LINKEDIN_STATE_COOKIE, signedState, {
    httpOnly: true,
    sameSite: "lax",
    secure: settings.isProduction,
    path: "/",
    maxAge: 10 * 60 * 1000
  });

  const authParams = new URLSearchParams({
    response_type: "code",
    client_id: settings.linkedinClientId,
    redirect_uri: settings.linkedinRedirectUri,
    state: stateToken,
    scope: "openid profile email"
  });

  return response.redirect(
    302,
    "https://www.linkedin.com/oauth/v2/authorization?" + authParams.toString()
  );
}

// Handle GET /api/auth/linkedin/callback by exchanging the code, fetching profile info, and signing in.
async function handleLinkedInCallback(request, response) {
  const settings = getEnvironmentSettings();
  const loginRedirectBase = settings.clientOrigin + "/pages/login.html";

  try {
    const { code, state, error, error_description: errorDescription } = request.query;

    if (error) {
      return response.redirect(
        302,
        loginRedirectBase +
          "?oauthError=" +
          encodeURIComponent(errorDescription || "LinkedIn sign-in was cancelled.")
      );
    }

    const signedStateCookie = extractCookieValue(
      request.headers.cookie,
      LINKEDIN_STATE_COOKIE
    );

    response.clearCookie(LINKEDIN_STATE_COOKIE, {
      httpOnly: true,
      sameSite: "lax",
      secure: settings.isProduction,
      path: "/"
    });

    if (!code || !state || !signedStateCookie) {
      return response.redirect(
        302,
        loginRedirectBase +
          "?oauthError=" +
          encodeURIComponent("Invalid or expired LinkedIn login state.")
      );
    }

    const decodedState = jwt.verify(signedStateCookie, settings.jwtSecret);
    if (decodedState.state !== state) {
      return response.redirect(
        302,
        loginRedirectBase +
          "?oauthError=" +
          encodeURIComponent("LinkedIn state mismatch. Please try again.")
      );
    }

    const tokenResponse = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: String(code),
        client_id: settings.linkedinClientId,
        client_secret: settings.linkedinClientSecret,
        redirect_uri: settings.linkedinRedirectUri
      }).toString()
    });

    const tokenPayload = await tokenResponse.json();
    if (!tokenResponse.ok || !tokenPayload.access_token) {
      return response.redirect(
        302,
        loginRedirectBase +
          "?oauthError=" +
          encodeURIComponent("Could not verify LinkedIn authorization code.")
      );
    }

    const userInfoResponse = await fetch("https://api.linkedin.com/v2/userinfo", {
      headers: { Authorization: "Bearer " + tokenPayload.access_token }
    });
    const userInfo = await userInfoResponse.json();

    if (!userInfoResponse.ok || !userInfo.email) {
      return response.redirect(
        302,
        loginRedirectBase +
          "?oauthError=" +
          encodeURIComponent("LinkedIn did not return an email address.")
      );
    }

    const email = String(userInfo.email).trim().toLowerCase();
    const fullName =
      (userInfo.name && String(userInfo.name).trim()) ||
      [userInfo.given_name, userInfo.family_name].filter(Boolean).join(" ").trim() ||
      email.split("@")[0];
    const linkedinId = userInfo.sub ? String(userInfo.sub) : null;

    const result = await runInTransaction(async function upsertLinkedInUser(connection) {
      const [existingUsers] = await connection.execute(
        "SELECT id, role, is_active FROM users WHERE email = ? LIMIT 1",
        [email]
      );

      if (existingUsers.length > 0) {
        const existingUser = existingUsers[0];
        if (!existingUser.is_active) {
          throw new ApplicationError(403, "This account is inactive.");
        }

        await connection.execute(
          `UPDATE student_profiles
           SET linkedin_id = COALESCE(linkedin_id, ?),
               linkedin_verified = TRUE,
               full_name = CASE WHEN full_name IS NULL OR full_name = '' THEN ? ELSE full_name END
           WHERE user_id = ?`,
          [linkedinId, fullName, existingUser.id]
        );

        return { userId: existingUser.id, role: existingUser.role, isNewUser: false };
      }

      const [departments] = await connection.execute(
        "SELECT id FROM departments ORDER BY id ASC LIMIT 1"
      );
      if (departments.length === 0) {
        throw new ApplicationError(500, "No departments configured.");
      }

      const placeholderPassword = crypto.randomBytes(32).toString("hex");
      const passwordHash = await bcrypt.hash(placeholderPassword, BCRYPT_SALT_ROUNDS);

      const [insertUser] = await connection.execute(
        "INSERT INTO users (email, password_hash, role) VALUES (?, ?, 'student')",
        [email, passwordHash]
      );

      await connection.execute(
        `INSERT INTO student_profiles (
           user_id, full_name, department_id, study_year, linkedin_id, linkedin_verified
         ) VALUES (?, ?, ?, 1, ?, TRUE)`,
        [insertUser.insertId, fullName.slice(0, 120), departments[0].id, linkedinId]
      );

      return { userId: insertUser.insertId, role: "student", isNewUser: true };
    });

    const token = jwt.sign(
      { userId: result.userId, role: result.role },
      settings.jwtSecret,
      { expiresIn: settings.jwtExpiresIn }
    );

    response.cookie(settings.authCookieName, token, buildAuthCookieOptions(settings));

    const targetPage = result.isNewUser
      ? "/pages/edit-my-profile.html?welcome=linkedin"
      : "/pages/dashboard.html";
    return response.redirect(302, settings.clientOrigin + targetPage);
  } catch (error) {
    return response.redirect(
      302,
      loginRedirectBase +
        "?oauthError=" +
        encodeURIComponent("LinkedIn sign-in failed. Please try again.")
    );
  }
}

module.exports = {
  registerStudent,
  loginUser,
  logoutUser,
  getCurrentUser,
  getLinkedInStatus,
  startLinkedInLogin,
  handleLinkedInCallback
};
