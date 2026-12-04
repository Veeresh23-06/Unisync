const express = require("express");
const { requireLogin } = require("../middleware/requireLogin");
const { validateRequest } = require("../middleware/validateRequest");
const {
  profileSearchValidationRules,
  profileIdParamValidationRules,
  updateProfileValidationRules
} = require("../validators/profileValidator");
const {
  searchProfiles,
  getProfileById,
  handleProfileUpdateById
} = require("../controllers/profileController");

const profileRouter = express.Router();

profileRouter.use(requireLogin);

// Search and filter visible student profiles with pagination.
profileRouter.get(
  "/",
  profileSearchValidationRules,
  validateRequest,
  searchProfiles
);

// View one student's public profile while respecting visibility and block rules.
profileRouter.get(
  "/:id",
  profileIdParamValidationRules,
  validateRequest,
  getProfileById
);

// Reject or handle profile updates by ID so users cannot edit another student's profile.
profileRouter.put(
  "/:id",
  profileIdParamValidationRules,
  updateProfileValidationRules,
  validateRequest,
  handleProfileUpdateById
);

module.exports = profileRouter;

