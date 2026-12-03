const { validationResult } = require("express-validator");
const { ApplicationError } = require("../utilities/applicationError");

// Collect express-validator errors and stop the request with HTTP 400 if any validation rule failed.
function validateRequest(request, response, next) {
  const result = validationResult(request);

  if (result.isEmpty()) {
    return next();
  }

  const formattedErrors = result.array().map(function formatValidationError(item) {
    return {
      field: item.path,
      message: item.msg
    };
  });

  return next(new ApplicationError(400, "Validation failed.", formattedErrors));
}

module.exports = {
  validateRequest
};
