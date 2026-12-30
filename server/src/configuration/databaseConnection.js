const mysql = require("mysql2/promise");
const { getEnvironmentSettings } = require("./environmentSettings");

let databasePool = null;

// Create the shared MySQL connection pool once using credentials from .env.
function getDatabasePool() {
  if (databasePool) {
    return databasePool;
  }

  const settings = getEnvironmentSettings();

  const isLocalHost =
    settings.databaseHost === "localhost" || settings.databaseHost === "127.0.0.1";

  const poolConfig = {
    host: settings.databaseHost,
    port: settings.databasePort,
    user: settings.databaseUser,
    password: settings.databasePassword,
    database: settings.databaseName,
    allowPublicKeyRetrieval: isLocalHost,
    connectTimeout: 20000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  };

  if (settings.databaseSsl) {
    poolConfig.ssl = {
      rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false"
    };
  }

  databasePool = mysql.createPool(poolConfig);
  databasePool.on("error", function handlePoolError(error) {
    console.error("Database pool error:", error && error.code ? error.code : error.message);
  });

  return databasePool;
}

const TRANSIENT_DB_ERRORS = new Set([
  "PROTOCOL_CONNECTION_LOST",
  "ECONNRESET",
  "ETIMEDOUT",
  "EPIPE"
]);

// Run a parameterized SQL query safely using placeholders (?), retrying once on dropped connections.
async function runQuery(sql, parameters = []) {
  const pool = getDatabasePool();
  try {
    const [rows] = await pool.execute(sql, parameters);
    return rows;
  } catch (error) {
    if (error && TRANSIENT_DB_ERRORS.has(error.code)) {
      const [rows] = await pool.execute(sql, parameters);
      return rows;
    }
    throw error;
  }
}

// Run multiple queries inside one MySQL transaction so all succeed together or all roll back on error.
async function runInTransaction(transactionWork) {
  const pool = getDatabasePool();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const result = await transactionWork(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  getDatabasePool,
  runQuery,
  runInTransaction
};
