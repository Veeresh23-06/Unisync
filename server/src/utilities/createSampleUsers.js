const path = require("path");
const dotenv = require("dotenv");
const mysql = require("mysql2/promise");
const bcrypt = require("bcrypt");

const SALT_ROUNDS = 10;
const DEMO_SHARED_PASSWORD = "UniSyncDemo@2026";

const SAMPLE_USER_ACCOUNTS = [
  { email: "aarav.sharma@example.com", role: "student" },
  { email: "diya.nair@example.com", role: "student" },
  { email: "rohan.mehta@example.com", role: "student" },
  { email: "sneha.patil@example.com", role: "student" },
  { email: "karthik.rao@example.com", role: "student" },
  { email: "ananya.kulkarni@example.com", role: "student" },
  { email: "vikram.joshi@example.com", role: "student" },
  { email: "meera.iyer@example.com", role: "student" },
  { email: "aditya.verma@example.com", role: "student" },
  { email: "pooja.hegde@example.com", role: "student" },
  { email: "nikhil.desai@example.com", role: "student" },
  { email: "tanvi.bhat@example.com", role: "student" },
  { email: "siddharth.menon@example.com", role: "student" },
  { email: "kavya.gowda@example.com", role: "student" },
  { email: "rahul.shetty@example.com", role: "student" }
];

// Load database settings from server/.env so credentials stay out of source code.
function loadEnvironmentVariables() {
  const envFilePath = path.resolve(__dirname, "../../.env");
  dotenv.config({ path: envFilePath });
}

// Create and return a single MySQL connection using values from environment variables.
async function openDatabaseConnection() {
  const host = process.env.DB_HOST || "localhost";
  const port = Number(process.env.DB_PORT) || 3306;
  const user = process.env.DB_USER;
  const password = process.env.DB_PASSWORD;
  const database = process.env.DB_NAME || "unisync";

  if (!user) {
    throw new Error("DB_USER is missing in server/.env");
  }

  const isLocalHost = host === "localhost" || host === "127.0.0.1";

  return mysql.createConnection({
    host: host,
    port: port,
    user: user,
    password: password,
    database: database,
    allowPublicKeyRetrieval: isLocalHost
  });
}

// Hash the shared demo password with bcrypt so plain-text passwords are never stored in MySQL.
async function hashDemoPassword() {
  return bcrypt.hash(DEMO_SHARED_PASSWORD, SALT_ROUNDS);
}

// Insert one synthetic user row using parameterized SQL, or refresh its hash if it already exists.
async function insertOrUpdateSampleUser(connection, userAccount, passwordHash) {
  const sql = `
    INSERT INTO users (email, password_hash, role, is_active)
    VALUES (?, ?, ?, TRUE)
    ON DUPLICATE KEY UPDATE
      password_hash = VALUES(password_hash),
      role = VALUES(role),
      is_active = TRUE
  `;

  await connection.execute(sql, [
    userAccount.email,
    passwordHash,
    userAccount.role
  ]);
}

// Seed all 15 synthetic student user accounts into the unisync database.
async function seedAllSampleUsers() {
  loadEnvironmentVariables();

  let connection = null;

  try {
    connection = await openDatabaseConnection();
    const passwordHash = await hashDemoPassword();

    for (const userAccount of SAMPLE_USER_ACCOUNTS) {
      await insertOrUpdateSampleUser(connection, userAccount, passwordHash);
    }

    console.log(
      "Successfully seeded " +
        SAMPLE_USER_ACCOUNTS.length +
        " synthetic users into unisync."
    );
    console.log(
      "Use the demo-only shared password documented in README.md to sign in."
    );
  } catch (error) {
    console.error("Failed to seed sample users:", error.message);
    process.exitCode = 1;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

seedAllSampleUsers();
