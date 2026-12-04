const express = require("express");
const { requireLogin } = require("../middleware/requireLogin");
const { validateRequest } = require("../middleware/validateRequest");
const { notificationIdParamRules } = require("../validators/notificationValidator");
const {
  listNotifications,
  markNotificationAsRead
} = require("../controllers/notificationController");

const notificationRouter = express.Router();

notificationRouter.use(requireLogin);

// List recent notifications for the signed-in student.
notificationRouter.get("/", listNotifications);

// Mark one of the signed-in student's notifications as read.
notificationRouter.patch(
  "/:id/read",
  notificationIdParamRules,
  validateRequest,
  markNotificationAsRead
);

module.exports = notificationRouter;

