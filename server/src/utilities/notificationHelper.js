// Insert one notification row using an active transaction connection or pool.
async function createNotification(executor, userId, type, message) {
  await executor.execute(
    "INSERT INTO notifications (user_id, type, message, is_read) VALUES (?, ?, ?, FALSE)",
    [userId, type, message]
  );
}

// Fetch a user's display name for building friendly notification messages.
async function getDisplayName(executor, userId) {
  const [rows] = await executor.execute(
    "SELECT full_name FROM student_profiles WHERE user_id = ? LIMIT 1",
    [userId]
  );

  if (rows.length > 0 && rows[0].full_name) {
    return rows[0].full_name;
  }

  return "A student";
}

module.exports = {
  createNotification,
  getDisplayName
};

