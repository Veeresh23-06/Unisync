const { getEnvironmentSettings } = require("../configuration/environmentSettings");
const { ApplicationError } = require("../utilities/applicationError");

const SAFE_HTTP_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// Protect cookie-authenticated state-changing endpoints against CSRF by checking Origin and a custom header.
function csrfProtection(request, response, next) {
  if (SAFE_HTTP_METHODS.has(request.method)) {
    return next();
  }

  const settings = getEnvironmentSettings();
  const originHeader = request.headers && request.headers.origin;
  const hostHeader = request.headers && request.headers.host;
  const protocol = request.protocol || "http";
  const sameOriginUrl = hostHeader ? protocol + "://" + hostHeader : null;

  if (
    originHeader &&
    originHeader !== settings.clientOrigin &&
    originHeader !== sameOriginUrl
  ) {
    return next(new ApplicationError(403, "Cross-site request origin is not allowed."));
  }

  const requestedWithHeader = request.headers["x-requested-with"];
  if (!requestedWithHeader) {
    return next(
      new ApplicationError(
        403,
        "Missing required security header (X-Requested-With)."
      )
    );
  }

  return next();
}

module.exports = {
  csrfProtection
};

