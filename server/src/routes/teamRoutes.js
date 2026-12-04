const express = require("express");
const { requireLogin } = require("../middleware/requireLogin");
const { validateRequest } = require("../middleware/validateRequest");
const {
  createTeamRules,
  teamIdParamRules,
  inviteTeammateRules,
  addProjectLinkRules,
  deleteProjectLinkRules
} = require("../validators/teamValidator");
const {
  createTeam,
  listMyTeams,
  getTeamDetails,
  inviteTeammate,
  leaveTeam,
  listTeamProjectLinks,
  addTeamProjectLink,
  deleteTeamProjectLink
} = require("../controllers/teamController");

const teamRouter = express.Router();

teamRouter.use(requireLogin);

// List teams the signed-in student belongs to, along with pending invitations.
teamRouter.get("/mine", listMyTeams);

// Create a new team with the signed-in student as accepted leader.
teamRouter.post("/", createTeamRules, validateRequest, createTeam);

// View full roster and role coverage for a team (members only).
teamRouter.get("/:id", teamIdParamRules, validateRequest, getTeamDetails);

// Invite a student to a team (team owner only).
teamRouter.post(
  "/:id/invitations",
  inviteTeammateRules,
  validateRequest,
  inviteTeammate
);

// Leave a team the signed-in student has joined.
teamRouter.delete("/:id/leave", teamIdParamRules, validateRequest, leaveTeam);

// List shared project links for a team (members only).
teamRouter.get(
  "/:id/project-links",
  teamIdParamRules,
  validateRequest,
  listTeamProjectLinks
);

// Add a project link to a team (members only).
teamRouter.post(
  "/:id/project-links",
  addProjectLinkRules,
  validateRequest,
  addTeamProjectLink
);

// Remove a project link from a team (author or team leader only).
teamRouter.delete(
  "/:id/project-links/:linkId",
  deleteProjectLinkRules,
  validateRequest,
  deleteTeamProjectLink
);

module.exports = teamRouter;

