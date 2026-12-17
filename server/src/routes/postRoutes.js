const express = require("express");
const { requireLogin } = require("../middleware/requireLogin");
const { validateRequest } = require("../middleware/validateRequest");
const {
  createPostValidationRules,
  postIdParamValidationRules,
  postUserIdParamValidationRules,
  listRecentPosts,
  listPostsByUser,
  createPost,
  deletePost
} = require("../controllers/postController");

const postRouter = express.Router();

postRouter.use(requireLogin);

// List recent posts across visible peers and self.
postRouter.get("/", listRecentPosts);

// List posts created by a specific student.
postRouter.get(
  "/user/:userId",
  postUserIdParamValidationRules,
  validateRequest,
  listPostsByUser
);

// Publish a new achievement, project, hackathon, or certification post.
postRouter.post("/", createPostValidationRules, validateRequest, createPost);

// Delete the signed-in student's own post.
postRouter.delete(
  "/:id",
  postIdParamValidationRules,
  validateRequest,
  deletePost
);

module.exports = postRouter;

