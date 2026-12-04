const express = require("express");
const { requireLogin } = require("../middleware/requireLogin");
const { validateRequest } = require("../middleware/validateRequest");
const {
  updateProfileValidationRules,
  updateVisibilityValidationRules
} = require("../validators/profileValidator");
const {
  getMyProfile,
  updateMyProfile,
  getMyProfileCompletion,
  updateMyVisibility,
  deleteMyAccount
} = require("../controllers/profileController");

const meRouter = express.Router();

meRouter.use(requireLogin);

// Get the signed-in student's own profile details.
meRouter.get("/profile", getMyProfile);

// Update only the signed-in student's profile, skills, and interests.
meRouter.put(
  "/profile",
  updateProfileValidationRules,
  validateRequest,
  updateMyProfile
);

// Get the signed-in student's profile completion percentage for the dashboard ring.
meRouter.get("/profile-completion", getMyProfileCompletion);

// Toggle profile visibility for the signed-in student.
meRouter.patch(
  "/visibility",
  updateVisibilityValidationRules,
  validateRequest,
  updateMyVisibility
);

// Permanently delete the signed-in student's account and cascaded data.
meRouter.delete("/account", deleteMyAccount);

module.exports = meRouter;

