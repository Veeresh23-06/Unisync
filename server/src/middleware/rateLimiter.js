const rateLimit = require("express-rate-limit");

const FIFTEEN_MINUTES_IN_MS = 15 * 60 * 1000;
const isProduction = process.env.NODE_ENV === "production";

// Send a consistent 429 JSON error when a client exceeds a rate limit.
function buildRateLimitResponse(message) {
  return function handleRateLimitExceeded(request, response) {
    response.status(429).json({
      success: false,
      message: message,
      errors: []
    });
  };
}

// Strict rate limiter for login and register routes (tight in production, relaxed for local demos).
const authRateLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES_IN_MS,
  max: isProduction ? 10 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  handler: buildRateLimitResponse(
    "Too many authentication attempts. Please try again after 15 minutes."
  )
});

// Looser general rate limiter for all other API routes, skipping login/register so they use the strict limit.
const generalApiRateLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES_IN_MS,
  max: isProduction ? 100 : 1000,
  standardHeaders: true,
  legacyHeaders: false,
  skip: function shouldSkipStrictAuthRoutes(request) {
    return request.path === "/auth/login" || request.path === "/auth/register";
  },
  handler: buildRateLimitResponse(
    "Too many requests. Please wait a few minutes and try again."
  )
});

module.exports = {
  authRateLimiter,
  generalApiRateLimiter
};
