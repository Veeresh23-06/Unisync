const { param } = require("express-validator");

// Validation rules for :id on notification routes.
const notificationIdParamRules = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("Notification ID must be a positive whole number.")
    .toInt()
];

module.exports = {
  notificationIdParamRules
};

