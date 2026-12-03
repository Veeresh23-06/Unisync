const path = require("path");
const dotenv = require("dotenv");
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");

// Load environment variables from server/.env so settings are never hardcoded in source files.
function loadEnvironmentVariables() {
  const envFilePath = path.resolve(__dirname, "../.env");
  dotenv.config({ path: envFilePath });
}

// Build strict CORS options so only the configured frontend origin can send requests with credentials.
function createCorsOptions() {
  const allowedOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5500";

  return {
    origin: allowedOrigin,
    credentials: true
  };
}

// Respond to GET /api/health so we can confirm the backend API server is alive.
function handleHealthCheck(request, response) {
  response.status(200).json({ status: "ok" });
}

// Create and configure the Express application with security headers, CORS, JSON parsing, and routes.
function createApplication() {
  const app = express();

  app.use(helmet());
  app.use(cors(createCorsOptions()));
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", handleHealthCheck);

  return app;
}

// Start the HTTP server on the configured port after loading environment variables.
function startServer() {
  loadEnvironmentVariables();

  const app = createApplication();
  const port = Number(process.env.PORT) || 5000;

  app.listen(port, function onServerStarted() {
    console.log("UniSync API server listening on port " + port);
  });
}

startServer();
