const { body, param, query } = require("express-validator");

// Verify that a report references either a user or an opportunity.
function requireReportTarget(value, meta) {
  const requestBody = meta.req.body || {};
  const hasUser =
    requestBody.reportedUserId !== undefined &&
    requestBody.reportedUserId !== null &&
    String(requestBody.reportedUserId).trim().length > 0;
  const hasOpportunity =
    requestBody.reportedOpportunityId !== undefined &&
    requestBody.reportedOpportunityId !== null &&
    String(requestBody.reportedOpportunityId).trim().length > 0;

  if (!hasUser && !hasOpportunity) {
    throw new Error("Please specify reportedUserId or reportedOpportunityId.");
  }

  return true;
}

// Validation rules for POST /api/reports.
const createReportRules = [
  body("reportedUserId")
    .optional({ nullable: true })
    .isInt({ min: 1 })
    .withMessage("reportedUserId must be a positive whole number.")
    .toInt(),

  body("reportedOpportunityId")
    .optional({ nullable: true })
    .isInt({ min: 1 })
    .withMessage("reportedOpportunityId must be a positive whole number.")
    .toInt(),

  body("reason")
    .trim()
    .notEmpty()
    .withMessage("Reason is required.")
    .isLength({ min: 5, max: 400 })
    .withMessage("Reason must be between 5 and 400 characters."),

  body("reason").custom(requireReportTarget)
];

// Validation rules for GET /api/reports query parameters (admin only).
const listReportsRules = [
  query("status")
    .optional()
    .trim()
    .isIn(["", "open", "reviewed", "dismissed"])
    .withMessage("Status filter must be open, reviewed, or dismissed.")
];

// Validation rules for PATCH /api/reports/:id (admin only).
const updateReportStatusRules = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("Report ID must be a positive whole number.")
    .toInt(),

  body("status")
    .trim()
    .notEmpty()
    .withMessage("Status is required.")
    .isIn(["open", "reviewed", "dismissed"])
    .withMessage("Status must be open, reviewed, or dismissed.")
];

module.exports = {
  createReportRules,
  listReportsRules,
  updateReportStatusRules
};

