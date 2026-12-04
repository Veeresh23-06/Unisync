const express = require("express");
const { requireLogin } = require("../middleware/requireLogin");
const {
  listSkills,
  listDepartments,
  listInterests
} = require("../controllers/profileController");

const referenceRouter = express.Router();

// List all skills for dropdowns and filter chips.
referenceRouter.get("/skills", requireLogin, listSkills);

// List all departments for dropdowns and filter chips.
referenceRouter.get("/departments", requireLogin, listDepartments);

// List all interests for profile chips and discovery filters.
referenceRouter.get("/interests", requireLogin, listInterests);

module.exports = referenceRouter;
