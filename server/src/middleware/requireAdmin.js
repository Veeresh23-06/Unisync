const { ApplicationError } = require("../utilities/applicationError");

// Restrict a route so only signed-in users with the admin role may continue.
function requireAdmin(request, response, next) {
  if (!request.user || request.user.role !== "admin") {
    return next(new ApplicationError(403, "Admin access is required for this action."));
  }

  return next();
}

module.exports = {
  requireAdmin
};
