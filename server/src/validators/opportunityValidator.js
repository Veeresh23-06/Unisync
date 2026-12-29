const { body, param, query } = require("express-validator");

// Check that a YYYY-MM-DD date string represents a valid calendar date strictly after today.
function validateFutureDateString(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    throw new Error("Deadline must be a valid date in YYYY-MM-DD format.");
  }

  const trimmed = value.trim();
  const parsedDate = new Date(trimmed + "T00:00:00");

  if (Number.isNaN(parsedDate.getTime())) {
    throw new Error("Deadline must be a valid calendar date.");
  }

  const now = new Date();
  const todayIso = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("-");

  if (trimmed <= todayIso) {
    throw new Error("Deadline must be a future date.");
  }

  return true;
}

// Validate the list of needed teammate roles on an opportunity.
function validateRolesArray(rolesList) {
  if (!Array.isArray(rolesList)) {
    throw new Error("Roles must be provided as a list.");
  }

  if (rolesList.length > 10) {
    throw new Error("You can list at most 10 needed roles per opportunity.");
  }

  for (const roleItem of rolesList) {
    if (!roleItem || typeof roleItem !== "object") {
      throw new Error("Each role entry must be an object.");
    }

    if (
      typeof roleItem.roleName !== "string" ||
      roleItem.roleName.trim().length < 2 ||
      roleItem.roleName.trim().length > 80
    ) {
      throw new Error("Each roleName must be between 2 and 80 characters.");
    }

    if (
      roleItem.requiredSkillId !== undefined &&
      roleItem.requiredSkillId !== null &&
      (!Number.isInteger(Number(roleItem.requiredSkillId)) ||
        Number(roleItem.requiredSkillId) < 1)
    ) {
      throw new Error("requiredSkillId must be a positive whole number.");
    }

    if (
      roleItem.requiredSkillName !== undefined &&
      roleItem.requiredSkillName !== null &&
      (typeof roleItem.requiredSkillName !== "string" ||
        roleItem.requiredSkillName.trim().length > 80)
    ) {
      throw new Error("requiredSkillName must be 80 characters or fewer.");
    }
  }

  return true;
}

// Validate optional external event URL (e.g. Unstop, Devfolio, or official hackathon page).
function validateOptionalEventUrl(value) {
  if (value === undefined || value === null || value === "") {
    return true;
  }
  if (typeof value !== "string" || value.trim().length > 255) {
    throw new Error("Event link must be 255 characters or fewer.");
  }
  let parsed;
  try {
    parsed = new URL(value.trim());
  } catch (error) {
    throw new Error("Please enter a valid http or https event URL.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Event link must start with http:// or https://.");
  }
  return true;
}

// Validation rules for POST /api/opportunities.
const createOpportunityRules = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Title is required.")
    .isLength({ min: 3, max: 160 })
    .withMessage("Title must be between 3 and 160 characters."),

  body("description")
    .trim()
    .notEmpty()
    .withMessage("Description is required.")
    .isLength({ min: 10, max: 3000 })
    .withMessage("Description must be between 10 and 3000 characters."),

  body("eventName")
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 160 })
    .withMessage("Event name must be 160 characters or fewer."),

  body("externalUrl").optional({ nullable: true }).custom(validateOptionalEventUrl),

  body("deadline")
    .notEmpty()
    .withMessage("Deadline is required.")
    .custom(validateFutureDateString),

  body("roles").optional().custom(validateRolesArray)
];

// Validation rules for GET /api/opportunities query parameters.
const listOpportunitiesRules = [
  query("status")
    .optional()
    .trim()
    .isIn(["", "open", "closed"])
    .withMessage("Status filter must be open or closed."),

  query("keyword")
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage("Keyword must be 100 characters or fewer."),

  query("page")
    .optional()
    .isInt({ min: 1, max: 1000 })
    .withMessage("Page must be a positive whole number.")
    .toInt(),

  query("limit")
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage("Limit must be between 1 and 20.")
    .toInt()
];

// Validation rules for :id on opportunity routes.
const opportunityIdParamRules = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("Opportunity ID must be a positive whole number.")
    .toInt()
];

// Validation rules for PATCH /api/opportunities/:id.
const updateOpportunityRules = [
  ...opportunityIdParamRules,

  body("title")
    .optional()
    .trim()
    .isLength({ min: 3, max: 160 })
    .withMessage("Title must be between 3 and 160 characters."),

  body("description")
    .optional()
    .trim()
    .isLength({ min: 10, max: 3000 })
    .withMessage("Description must be between 10 and 3000 characters."),

  body("eventName")
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 160 })
    .withMessage("Event name must be 160 characters or fewer."),

  body("externalUrl").optional({ nullable: true }).custom(validateOptionalEventUrl),

  body("deadline").optional().custom(validateFutureDateString),

  body("status")
    .optional()
    .trim()
    .isIn(["open", "closed"])
    .withMessage("Status must be open or closed."),

  body("roles").optional().custom(validateRolesArray)
];

module.exports = {
  createOpportunityRules,
  listOpportunitiesRules,
  opportunityIdParamRules,
  updateOpportunityRules
};

