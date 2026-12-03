const { ApplicationError } = require("../utilities/applicationError");

// Convert any thrown or forwarded error into a consistent JSON response without leaking internals.
function errorHandler(error, request, response, next) {
  if (response.headersSent) {
    return next(error);
  }

  if (error instanceof ApplicationError) {
    return response.status(error.statusCode).json({
      success: false,
      message: error.message,
      errors: Array.isArray(error.errors) ? error.errors : []
    });
  }

  if (error && error.type === "entity.parse.failed") {
    return response.status(400).json({
      success: false,
      message: "Invalid JSON request body.",
      errors: []
    });
  }

  console.error("Unexpected server error:", error ? error.message : "Unknown error");

  return response.status(500).json({
    success: false,
    message: "An unexpected server error occurred.",
    errors: []
  });
}

module.exports = {
  errorHandler
};
