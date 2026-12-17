const jwt = require("jsonwebtoken");
const { getEnvironmentSettings } = require("../configuration/environmentSettings");
const { runQuery } = require("../configuration/databaseConnection");
const { ApplicationError } = require("../utilities/applicationError");

// Parse a single named cookie value from the raw HTTP Cookie header without extra dependencies.
function extractCookieValue(cookieHeader, targetName) {
  if (!cookieHeader || typeof cookieHeader !== "string") {
    return null;
  }

  const cookieParts = cookieHeader.split(";");

  for (const rawPart of cookieParts) {
    const trimmedPart = rawPart.trim();
    const equalsIndex = trimmedPart.indexOf("=");

    if (equalsIndex === -1) {
      continue;
    }

    const cookieName = trimmedPart.slice(0, equalsIndex).trim();
    const rawCookieValue = trimmedPart.slice(equalsIndex + 1).trim();

    if (cookieName === targetName) {
      try {
        return decodeURIComponent(rawCookieValue);
      } catch (error) {
        return null;
      }
    }
  }

  return null;
}

// Verify the JWT stored in the httpOnly cookie and attach the active user to request.user.
async function requireLogin(request, response, next) {
  try {
    const settings = getEnvironmentSettings();
    const token = extractCookieValue(request.headers.cookie, settings.authCookieName);

    if (!token) {
      return next(new ApplicationError(401, "Authentication required. Please sign in."));
    }

    let decodedPayload;

    try {
      decodedPayload = jwt.verify(token, settings.jwtSecret);
    } catch (jwtError) {
      return next(
        new ApplicationError(401, "Invalid or expired session. Please sign in again.")
      );
    }

    const users = await runQuery(
      "SELECT id, email, role, is_active FROM users WHERE id = ? LIMIT 1",
      [decodedPayload.userId]
    );

    if (users.length === 0 || !users[0].is_active) {
      return next(
        new ApplicationError(401, "Session is no longer valid. Please sign in again.")
      );
    }

    request.user = {
      id: users[0].id,
      email: users[0].email,
      role: users[0].role
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  extractCookieValue,
  requireLogin
};
