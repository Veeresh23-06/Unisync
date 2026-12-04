const { body, param } = require("express-validator");

// Validation rules for POST /api/connections.
const sendConnectionRequestRules = [
  body("receiverId")
    .notEmpty()
    .withMessage("receiverId is required.")
    .isInt({ min: 1 })
    .withMessage("receiverId must be a positive whole number.")
    .toInt(),

  body("message")
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 300 })
    .withMessage("Message must be 300 characters or fewer.")
];

// Validation rules for PATCH /api/connections/:id.
const respondConnectionRequestRules = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("Connection request ID must be a positive whole number.")
    .toInt(),

  body("status")
    .trim()
    .notEmpty()
    .withMessage("Status is required.")
    .isIn(["accepted", "declined"])
    .withMessage("Status must be accepted or declined.")
];

module.exports = {
  sendConnectionRequestRules,
  respondConnectionRequestRules
};

