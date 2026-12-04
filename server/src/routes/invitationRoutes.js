const express = require("express");
const { requireLogin } = require("../middleware/requireLogin");
const { validateRequest } = require("../middleware/validateRequest");
const { respondInvitationRules } = require("../validators/teamValidator");
const { respondToTeamInvitation } = require("../controllers/teamController");

const invitationRouter = express.Router();

invitationRouter.use(requireLogin);

// Accept or decline a pending team invitation for the signed-in student.
invitationRouter.patch(
  "/:id",
  respondInvitationRules,
  validateRequest,
  respondToTeamInvitation
);

module.exports = invitationRouter;

