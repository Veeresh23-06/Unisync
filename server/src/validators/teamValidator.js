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

module.exports = {
  createTeamRules,
  teamIdParamRules,
  inviteTeammateRules,
  respondInvitationRules
};

