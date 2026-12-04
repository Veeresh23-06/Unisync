const express = require("express");
const { requireLogin } = require("../middleware/requireLogin");
const { getDashboardSummary } = require("../controllers/dashboardController");

const dashboardRouter = express.Router();

dashboardRouter.use(requireLogin);

// Return real dashboard counts, upcoming opportunities, and suggested teammates.
dashboardRouter.get("/summary", getDashboardSummary);

module.exports = dashboardRouter;

