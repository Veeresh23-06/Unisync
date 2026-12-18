const { runQuery, runInTransaction } = require("../configuration/databaseConnection");
const { ApplicationError } = require("../utilities/applicationError");

// Handle POST /api/blocks to block another user and cancel any pending connection request between them.
async function blockUser(request, response, next) {
  try {
    const blockerId = request.user.id;
    const blockedUserId = Number(request.body.blockedUserId);

    if (blockerId === blockedUserId) {
      return next(new ApplicationError(400, "You cannot block yourself."));
    }

    const targetUsers = await runQuery(
      "SELECT id FROM users WHERE id = ? AND is_active = TRUE LIMIT 1",
      [blockedUserId]
    );

    if (targetUsers.length === 0) {
      return next(new ApplicationError(404, "User to block was not found."));
    }

    await runInTransaction(async function applyBlock(connection) {
      await connection.execute(
        "INSERT IGNORE INTO blocked_users (blocker_id, blocked_id) VALUES (?, ?)",
        [blockerId, blockedUserId]
      );

      await connection.execute(
        `DELETE FROM connection_requests
         WHERE ((sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?))
           AND status = 'pending'`,
        [blockerId, blockedUserId, blockedUserId, blockerId]
      );
    });

    return response.status(201).json({
      success: true,
      data: {
        blockedUserId: blockedUserId
      }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle DELETE /api/blocks/:userId to remove a block created by the signed-in user.
async function unblockUser(request, response, next) {
  try {
    const blockerId = request.user.id;
    const blockedUserId = Number(request.params.userId);

    const result = await runQuery(
      "DELETE FROM blocked_users WHERE blocker_id = ? AND blocked_id = ?",
      [blockerId, blockedUserId]
    );

    if (result.affectedRows === 0) {
      return next(new ApplicationError(404, "Block record not found."));
    }

    return response.status(200).json({
      success: true,
      data: {
        message: "User unblocked successfully."
      }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle GET /api/blocks to list users currently blocked by the signed-in user.
async function listBlockedUsers(request, response, next) {
  try {
    const rows = await runQuery(
      `SELECT
         bu.blocked_id AS userId,
         sp.full_name AS fullName,
         d.name AS departmentName
       FROM blocked_users bu
       JOIN student_profiles sp ON sp.user_id = bu.blocked_id
       JOIN departments d ON d.id = sp.department_id
       WHERE bu.blocker_id = ?
       ORDER BY sp.full_name ASC`,
      [request.user.id]
    );

    return response.status(200).json({
      success: true,
      data: {
        blockedUsers: rows
      }
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  blockUser,
  unblockUser,
  listBlockedUsers
};

