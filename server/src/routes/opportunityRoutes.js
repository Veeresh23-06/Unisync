const express = require("express");
const { requireLogin } = require("../middleware/requireLogin");
const { validateRequest } = require("../middleware/validateRequest");
const {
  createOpportunityRules,
  listOpportunitiesRules,
  opportunityIdParamRules,
  updateOpportunityRules
} = require("../validators/opportunityValidator");
const {
  createOpportunity,
  listOpportunities,
  getOpportunityById,
  updateOpportunity
} = require("../controllers/opportunityController");

const opportunityRouter = express.Router();

opportunityRouter.use(requireLogin);

// List and filter hackathon or project opportunities with pagination.
opportunityRouter.get(
  "/",
  listOpportunitiesRules,
  validateRequest,
  listOpportunities
);

// Publish a new opportunity listing owned by the signed-in student.
opportunityRouter.post(
  "/",
  createOpportunityRules,
  validateRequest,
  createOpportunity
);

// View full details for one opportunity.
opportunityRouter.get(
  "/:id",
  opportunityIdParamRules,
  validateRequest,
  getOpportunityById
);

// Edit or close an opportunity (owner only).
opportunityRouter.patch(
  "/:id",
  updateOpportunityRules,
  validateRequest,
  updateOpportunity
);

module.exports = opportunityRouter;

