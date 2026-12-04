const { body, param } = require("express-validator");

// Validation rules for POST /api/teams.
const createTeamRules = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Team name is required.")
    .isLength({ min: 2, max: 120 })
    .withMessage("Team name must be between 2 and 120 characters."),

  body("tagline")
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 200 })
    .withMessage("Tagline must be 200 characters or fewer."),

  body("opportunityId")
    .optional({ nullable: true })
    .isInt({ min: 1 })
    .withMessage("opportunityId must be a positive whole number.")
    .toInt(),

  body("leaderRoleName")
    .optional({ nullable: true })
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage("Leader role name must be between 2 and 80 characters.")
];

// Validation rules for :id parameter on team and invitation routes.
const teamIdParamRules = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("Team ID must be a positive whole number.")
    .toInt()
];

// Validation rules for POST /api/teams/:id/invitations.
const inviteTeammateRules = [
  ...teamIdParamRules,

  body("userId")
    .notEmpty()
    .withMessage("userId is required.")
    .isInt({ min: 1 })
    .withMessage("userId must be a positive whole number.")
    .toInt(),

  body("roleName")
    .trim()
    .notEmpty()
    .withMessage("roleName is required.")
    .isLength({ min: 2, max: 80 })
    .withMessage("Role name must be between 2 and 80 characters.")
];

// Validation rules for PATCH /api/invitations/:id.
const respondInvitationRules = [
  ...teamIdParamRules,

  body("status")
    .trim()
    .notEmpty()
    .withMessage("Status is required.")
    .isIn(["accepted", "declined"])
    .withMessage("Status must be accepted or declined.")
];

// Validate that a project link URL uses http or https.
function validateProjectHttpUrl(value) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error("Project URL is required.");
  }

  const trimmed = value.trim();
  if (trimmed.length > 255) {
    throw new Error("Project URL must be 255 characters or fewer.");
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(trimmed);
  } catch (error) {
    throw new Error("Please enter a valid http or https URL.");
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new Error("Project URL must start with http:// or https://.");
  }

  return true;
}

// Validation rules for POST /api/teams/:id/project-links.
const addProjectLinkRules = [
  ...teamIdParamRules,

  body("title")
    .trim()
    .notEmpty()
    .withMessage("Link title is required.")
    .isLength({ min: 2, max: 120 })
    .withMessage("Link title must be between 2 and 120 characters."),

  body("url").custom(validateProjectHttpUrl)
];

// Validation rules for DELETE /api/teams/:id/project-links/:linkId.
const deleteProjectLinkRules = [
  ...teamIdParamRules,

  param("linkId")
    .isInt({ min: 1 })
    .withMessage("Project link ID must be a positive whole number.")
    .toInt()
];

module.exports = {
  createTeamRules,
  teamIdParamRules,
  inviteTeammateRules,
  respondInvitationRules,
  addProjectLinkRules,
  deleteProjectLinkRules
};

