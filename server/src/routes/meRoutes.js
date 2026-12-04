const express = require("express");
const { requireLogin } = require("../middleware/requireLogin");
const { validateRequest } = require("../middleware/validateRequest");
const { updateProfileValidationRules } = require("../validators/profileValidator");
const {
  getMyProfile,
  updateMyProfile,
  getMyProfileCompletion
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

module.exports = meRouter;

