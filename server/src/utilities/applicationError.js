// Custom error class for predictable HTTP errors that are safe to return to the client.
class ApplicationError extends Error {
  // Store the HTTP status code, user-safe message, and optional field error details.
  constructor(statusCode, message, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

module.exports = {
  ApplicationError
};
