const { body } = require("express-validator");

// Normalize email addresses cleanly to trimmed lowercase without removing dots.
function normalizeEmailValue(value) {
  if (typeof value !== "string") {
    return value;
  }

  return value.trim().toLowerCase();
}

// Check that either a department name or a department ID was supplied in the request body.
function requireDepartmentField(value, meta) {
  const requestBody = meta.req.body || {};
  const hasDepartmentName =
    typeof requestBody.department === "string" &&
    requestBody.department.trim().length > 0;
  const hasDepartmentId =
    requestBody.departmentId !== undefined &&
    requestBody.departmentId !== null &&
    String(requestBody.departmentId).trim().length > 0;

  if (!hasDepartmentName && !hasDepartmentId) {
    throw new Error("Department is required.");
  }

  return true;
}

// Validation rules for POST /api/auth/register.
const registerValidationRules = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required.")
    .isEmail()
    .withMessage("Please enter a valid email address.")
    .isLength({ max: 254 })
    .withMessage("Email must be 254 characters or fewer.")
    .customSanitizer(normalizeEmailValue),

  body("password")
    .isString()
    .withMessage("Password is required.")
    .isLength({ min: 8, max: 72 })
    .withMessage("Password must be between 8 and 72 characters.")
    .matches(/[A-Za-z]/)
    .withMessage("Password must contain at least one letter.")
    .matches(/[0-9]/)
    .withMessage("Password must contain at least one number."),

  body("fullName")
    .trim()
    .notEmpty()
    .withMessage("Full name is required.")
    .isLength({ min: 2, max: 120 })
    .withMessage("Full name must be between 2 and 120 characters."),

  body("department")
    .optional()
    .trim()
    .isLength({ min: 1, max: 80 })
    .withMessage("Department must be 80 characters or fewer."),

  body("departmentId")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Department ID must be a positive whole number.")
    .toInt(),

  body("department").custom(requireDepartmentField),

  body("studyYear")
    .notEmpty()
    .withMessage("Study year is required.")
    .isInt({ min: 1, max: 4 })
    .withMessage("Study year must be between 1 and 4.")
    .toInt()
];

// Validation rules for POST /api/auth/login.
const loginValidationRules = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required.")
    .isEmail()
    .withMessage("Please enter a valid email address.")
    .customSanitizer(normalizeEmailValue),

  body("password")
    .isString()
    .withMessage("Password is required.")
    .notEmpty()
    .withMessage("Password is required.")
];

module.exports = {
  registerValidationRules,
  loginValidationRules
};
