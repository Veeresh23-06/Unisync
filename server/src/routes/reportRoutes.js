const express = require("express");
const { requireLogin } = require("../middleware/requireLogin");
const { requireAdmin } = require("../middleware/requireAdmin");
const { validateRequest } = require("../middleware/validateRequest");
const {
  createReportRules,
  listReportsRules,
  updateReportStatusRules
} = require("../validators/reportValidator");
const {
  createReport,
  listReports,
  updateReportStatus
} = require("../controllers/reportController");

const reportRouter = express.Router();

reportRouter.use(requireLogin);

// Submit a safety report against a user or opportunity.
reportRouter.post("/", createReportRules, validateRequest, createReport);

// List all reports for moderation review (admin only).
reportRouter.get(
  "/",
  requireAdmin,
  listReportsRules,
  validateRequest,
  listReports
);

// Update a report's review status (admin only).
reportRouter.patch(
  "/:id",
  requireAdmin,
  updateReportStatusRules,
  validateRequest,
  updateReportStatus
);

module.exports = reportRouter;

