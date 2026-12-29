const path = require("path");
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const {
  getEnvironmentSettings,
  assertRequiredSettings
} = require("./configuration/environmentSettings");
const { ensureDatabaseSchema } = require("./configuration/databaseSchema");
const { generalApiRateLimiter } = require("./middleware/rateLimiter");
const { csrfProtection } = require("./middleware/csrfProtection");
const { notFoundHandler } = require("./middleware/notFoundHandler");
const { errorHandler } = require("./middleware/errorHandler");
const authRouter = require("./routes/authRoutes");
const profileRouter = require("./routes/profileRoutes");
const meRouter = require("./routes/meRoutes");
const referenceRouter = require("./routes/referenceRoutes");
const blockRouter = require("./routes/blockRoutes");
const connectionRouter = require("./routes/connectionRoutes");
const opportunityRouter = require("./routes/opportunityRoutes");
const teamRouter = require("./routes/teamRoutes");
const invitationRouter = require("./routes/invitationRoutes");
const notificationRouter = require("./routes/notificationRoutes");
const reportRouter = require("./routes/reportRoutes");
const dashboardRouter = require("./routes/dashboardRoutes");
const postRouter = require("./routes/postRoutes");

// Build strict CORS options so only the configured frontend origin can send requests with credentials.
function createCorsOptions(settings) {
  return {
    origin: settings.clientOrigin,
    credentials: true,
    allowedHeaders: ["Content-Type", "X-Requested-With"]
  };
}

// Respond to GET /api/health so we can confirm the backend API server is alive.
function handleHealthCheck(request, response) {
  response.status(200).json({
    success: true,
    data: {
      status: "ok"
    }
  });
}

// Create and configure the Express application with security, CORS, rate limits, routes, and error handlers.
function createApplication() {
  const settings = getEnvironmentSettings();
  const app = express();
  const clientDirectory = path.resolve(__dirname, "../../client");

  app.set("trust proxy", 1);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
          imgSrc: ["'self'", "data:", "https:"]
        }
      }
    })
  );
  app.use(cors(createCorsOptions(settings)));
  app.use(express.json({ limit: "2mb" }));
  app.use("/api", csrfProtection);
  app.use("/api", generalApiRateLimiter);

  app.get("/favicon.ico", function redirectFavicon(request, response) {
    response.redirect(302, "/favicon.svg");
  });
  app.get("/", function redirectRoot(request, response) {
    response.redirect(302, "/pages/landing-page.html");
  });
  app.use(express.static(clientDirectory));

  app.get("/api/health", handleHealthCheck);
  app.use("/api/auth", authRouter);
  app.use("/api/profiles", profileRouter);
  app.use("/api/me", meRouter);
  app.use("/api/blocks", blockRouter);
  app.use("/api/connections", connectionRouter);
  app.use("/api/opportunities", opportunityRouter);
  app.use("/api/teams", teamRouter);
  app.use("/api/invitations", invitationRouter);
  app.use("/api/notifications", notificationRouter);
  app.use("/api/reports", reportRouter);
  app.use("/api/dashboard", dashboardRouter);
  app.use("/api/posts", postRouter);
  app.use("/api", referenceRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

// Validate required environment variables, bind the HTTP port immediately, and verify schema in background.
function startServer() {
  assertRequiredSettings();

  const settings = getEnvironmentSettings();
  const app = createApplication();

  app.listen(settings.port, "0.0.0.0", function onServerStarted() {
    console.log("UniSync API server listening on port " + settings.port);
    ensureDatabaseSchema()
      .then(function onSchemaReady() {
        console.log("Database schema verified.");
      })
      .catch(function onSchemaWarning(error) {
        console.error("Database schema initialization warning:", error.message);
      });
  });
}

if (require.main === module) {
  process.on("unhandledRejection", function onUnhandledRejection(reason) {
    console.error("Unhandled promise rejection:", reason);
  });
  process.on("uncaughtException", function onUncaughtException(error) {
    console.error("Uncaught exception:", error);
  });
  startServer();
}

module.exports = {
  createApplication,
  startServer
};
