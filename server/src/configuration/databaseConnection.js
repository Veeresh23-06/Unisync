const mysql = require("mysql2/promise");
const { getEnvironmentSettings } = require("./environmentSettings");

let databasePool = null;

// Create the shared MySQL connection pool once using credentials from .env.
function getDatabasePool() {
  if (databasePool) {
    return databasePool;
  }

  const settings = getEnvironmentSettings();

  databasePool = mysql.createPool({
    host: settings.databaseHost,
    user: settings.databaseUser,
    password: settings.databasePassword,
    database: settings.databaseName,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  return databasePool;
}

// Run a parameterized SQL query safely using placeholders (?) instead of string concatenation.
async function runQuery(sql, parameters = []) {
  const pool = getDatabasePool();
  const [rows] = await pool.execute(sql, parameters);
  return rows;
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
