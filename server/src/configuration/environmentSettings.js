const path = require("path");
const dotenv = require("dotenv");

// Load variables from server/.env into process.env once at startup.
function loadEnvironmentFile() {
  const envFilePath = path.resolve(__dirname, "../../.env");
  dotenv.config({ path: envFilePath });
}

loadEnvironmentFile();

// Return all backend configuration values read from environment variables with safe defaults for non-secrets.
function getEnvironmentSettings() {
  const nodeEnvironment = process.env.NODE_ENV || "development";

  const port = Number(process.env.PORT) || 5000;

  return {
    port: port,
    nodeEnvironment: nodeEnvironment,
    isProduction: nodeEnvironment === "production",
    clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5500",
    databaseHost: process.env.DB_HOST || "localhost",
    databasePort: Number(process.env.DB_PORT) || 3306,
    databaseUser: process.env.DB_USER || "",
    databasePassword: process.env.DB_PASSWORD || "",
    databaseName: process.env.DB_NAME || "unisync",
    databaseSsl: process.env.DB_SSL === "true",
    jwtSecret: process.env.JWT_SECRET || "",
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
    authCookieName: "unisyncToken",
    linkedinClientId: process.env.LINKEDIN_CLIENT_ID || "",
    linkedinClientSecret: process.env.LINKEDIN_CLIENT_SECRET || "",
    linkedinRedirectUri:
      process.env.LINKEDIN_REDIRECT_URI ||
      `http://localhost:${port}/api/auth/linkedin/callback`
  };
}

// Verify required security and database settings exist before handling requests.
function assertRequiredSettings() {
  const settings = getEnvironmentSettings();

  if (!settings.databaseUser) {
    throw new Error("Missing required environment variable: DB_USER");
  }

  if (!settings.jwtSecret) {
    throw new Error("Missing required environment variable: JWT_SECRET");
  }
}

module.exports = {
  getEnvironmentSettings,
  assertRequiredSettings
};
