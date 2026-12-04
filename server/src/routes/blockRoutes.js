const express = require("express");
const { requireLogin } = require("../middleware/requireLogin");
const { validateRequest } = require("../middleware/validateRequest");
const {
  createBlockValidationRules,
  blockUserIdParamValidationRules
} = require("../validators/blockValidator");
const {
  blockUser,
  unblockUser,
  listBlockedUsers
} = require("../controllers/blockController");

const blockRouter = express.Router();

blockRouter.use(requireLogin);

// List users currently blocked by the signed-in student.
blockRouter.get("/", listBlockedUsers);

// Block another user so they cannot appear in discovery or send requests.
blockRouter.post("/", createBlockValidationRules, validateRequest, blockUser);

// Unblock a previously blocked user.
blockRouter.delete(
  "/:userId",
  blockUserIdParamValidationRules,
  validateRequest,
  unblockUser
);

module.exports = blockRouter;

