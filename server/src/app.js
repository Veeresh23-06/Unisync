const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const {
  getEnvironmentSettings,
  assertRequiredSettings
} = require("./configuration/environmentSettings");
const { generalApiRateLimiter } = require("./middleware/rateLimiter");
const { notFoundHandler } = require("./middleware/notFoundHandler");
const { errorHandler } = require("./middleware/errorHandler");
const authRouter = require("./routes/authRoutes");

// Build strict CORS options so only the configured frontend origin can send requests with credentials.
function createCorsOptions(settings) {
  return {
    origin: settings.clientOrigin,
    credentials: true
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

  app.use(helmet());
  app.use(cors(createCorsOptions(settings)));
  app.use(express.json({ limit: "100kb" }));
  app.use("/api", generalApiRateLimiter);

  app.get("/api/health", handleHealthCheck);
  app.use("/api/auth", authRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

// Validate required environment variables and start listening for HTTP requests.
function startServer() {
  assertRequiredSettings();

  const settings = getEnvironmentSettings();
  const app = createApplication();

  app.listen(settings.port, function onServerStarted() {
    console.log("UniSync API server listening on port " + settings.port);
  });
}

if (require.main === module) {
  startServer();
}

module.exports = {
  createApplication,
  startServer
};
