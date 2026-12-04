const { body, param } = require("express-validator");

// Validation rules for POST /api/blocks.
const createBlockValidationRules = [
  body("blockedUserId")
    .notEmpty()
    .withMessage("blockedUserId is required.")
    .isInt({ min: 1 })
    .withMessage("blockedUserId must be a positive whole number.")
    .toInt()
];

// Validation rules for DELETE /api/blocks/:userId.
const blockUserIdParamValidationRules = [
  param("userId")
    .isInt({ min: 1 })
    .withMessage("User ID must be a positive whole number.")
    .toInt()
];

module.exports = {
  createBlockValidationRules,
  blockUserIdParamValidationRules
};

