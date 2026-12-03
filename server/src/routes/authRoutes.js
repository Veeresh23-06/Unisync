const express = require("express");
const {
  registerStudent,
  loginUser,
  logoutUser,
  getCurrentUser
} = require("../controllers/authController");
const {
  registerValidationRules,
  loginValidationRules
} = require("../validators/authValidator");
const { validateRequest } = require("../middleware/validateRequest");
const { requireLogin } = require("../middleware/requireLogin");
const { authRateLimiter } = require("../middleware/rateLimiter");

const authRouter = express.Router();

// Register a new student account with strict rate limiting and server-side validation.
authRouter.post(
  "/register",
  authRateLimiter,
  registerValidationRules,
  validateRequest,
  registerStudent
);

// Sign in an existing user and issue an httpOnly JWT cookie.
authRouter.post(
  "/login",
  authRateLimiter,
  loginValidationRules,
  validateRequest,
  loginUser
);

// Clear the authentication cookie to end the user's session.
authRouter.post("/logout", logoutUser);

// Return the currently authenticated user's non-sensitive account summary.
authRouter.get("/me", requireLogin, getCurrentUser);

module.exports = authRouter;
