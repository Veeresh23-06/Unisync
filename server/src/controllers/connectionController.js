const { runQuery, runInTransaction } = require("../configuration/databaseConnection");
const { ApplicationError } = require("../utilities/applicationError");
const { createNotification, getDisplayName } = require("../utilities/notificationHelper");

// Check whether either user has blocked the other.
async function hasBlockBetweenUsers(userA, userB) {
  const rows = await runQuery(
    `SELECT 1 FROM blocked_users
     WHERE (blocker_id = ? AND blocked_id = ?)
        OR (blocker_id = ? AND blocked_id = ?)
     LIMIT 1`,
    [userA, userB, userB, userA]
  );

  return rows.length > 0;
}

// Handle POST /api/connections to send a collaboration request and notify the receiver.
async function sendConnectionRequest(request, response, next) {
  try {
    const senderId = request.user.id;
    const receiverId = Number(request.body.receiverId);
    const message = request.body.message ? request.body.message.trim() : null;

    if (senderId === receiverId) {
      return next(
        new ApplicationError(400, "You cannot send a connection request to yourself.")
      );
    }

    const receiverRows = await runQuery(
      "SELECT id FROM users WHERE id = ? AND is_active = TRUE LIMIT 1",
      [receiverId]
    );

    if (receiverRows.length === 0) {
      return next(new ApplicationError(404, "Target student was not found."));
    }

    const isBlocked = await hasBlockBetweenUsers(senderId, receiverId);
    if (isBlocked) {
      return next(
        new ApplicationError(403, "Cannot send a connection request to this user.")
      );
    }

    const existingRows = await runQuery(
      `SELECT id, status FROM connection_requests
       WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
       LIMIT 1`,
      [senderId, receiverId, receiverId, senderId]
    );

    if (existingRows.length > 0) {
      return next(
        new ApplicationError(
          409,
          "A connection or request already exists between you and this student."
        )
      );
    }

    const createdRequest = await runInTransaction(async function insertRequestAndNotify(
      connection
    ) {
      const [insertResult] = await connection.execute(
        `INSERT INTO connection_requests (sender_id, receiver_id, message, status)
         VALUES (?, ?, ?, 'pending')`,
        [senderId, receiverId, message]
      );

      const senderName = await getDisplayName(connection, senderId);
      await createNotification(
        connection,
        receiverId,
        "connection_request",
        senderName + " sent you a collaboration request."
      );

      return {
        id: insertResult.insertId,
        senderId: senderId,
        receiverId: receiverId,
        message: message || "",
        status: "pending"
      };
    });

    return response.status(201).json({
      success: true,
      data: {
        request: createdRequest
      }
    });
  } catch (error) {
    if (error && error.code === "ER_DUP_ENTRY") {
      return next(
        new ApplicationError(
          409,
          "A connection or request already exists between you and this student."
        )
      );
    }

    return next(error);
  }
}

// Handle GET /api/connections/requests to list incoming and outgoing connection requests.
async function listConnectionRequests(request, response, next) {
  try {
    const userId = request.user.id;

    const incoming = await runQuery(
      `SELECT
         cr.id,
         cr.sender_id AS peerUserId,
         sp.full_name AS fullName,
         d.name AS departmentName,
         sp.study_year AS studyYear,
         cr.message,
         cr.status,
         cr.created_at AS createdAt
       FROM connection_requests cr
       JOIN student_profiles sp ON sp.user_id = cr.sender_id
       JOIN departments d ON d.id = sp.department_id
       WHERE cr.receiver_id = ?
         AND NOT EXISTS (
           SELECT 1 FROM blocked_users bu
           WHERE (bu.blocker_id = ? AND bu.blocked_id = cr.sender_id)
              OR (bu.blocker_id = cr.sender_id AND bu.blocked_id = ?)
         )
       ORDER BY cr.created_at DESC`,
      [userId, userId, userId]
    );

    const outgoing = await runQuery(
      `SELECT
         cr.id,
         cr.receiver_id AS peerUserId,
         sp.full_name AS fullName,
         d.name AS departmentName,
         sp.study_year AS studyYear,
         cr.message,
         cr.status,
         cr.created_at AS createdAt
       FROM connection_requests cr
       JOIN student_profiles sp ON sp.user_id = cr.receiver_id
       JOIN departments d ON d.id = sp.department_id
       WHERE cr.sender_id = ?
         AND NOT EXISTS (
           SELECT 1 FROM blocked_users bu
           WHERE (bu.blocker_id = ? AND bu.blocked_id = cr.receiver_id)
              OR (bu.blocker_id = cr.receiver_id AND bu.blocked_id = ?)
         )
       ORDER BY cr.created_at DESC`,
      [userId, userId, userId]
    );

    return response.status(200).json({
      success: true,
      data: {
        incoming: incoming,
        outgoing: outgoing
      }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle PATCH /api/connections/:id so only the receiver can accept or decline while pending.
async function respondToConnectionRequest(request, response, next) {
  try {
    const requestId = Number(request.params.id);
    const nextStatus = request.body.status;

    const rows = await runQuery(
      "SELECT id, sender_id, receiver_id, status FROM connection_requests WHERE id = ? LIMIT 1",
      [requestId]
    );

    if (rows.length === 0) {
      return next(new ApplicationError(404, "Connection request not found."));
    }

    const connectionRequest = rows[0];

    if (connectionRequest.receiver_id !== request.user.id) {
      return next(
        new ApplicationError(
          403,
          "Only the recipient can respond to this connection request."
        )
      );
    }

    if (connectionRequest.status !== "pending") {
      return next(
        new ApplicationError(409, "This connection request has already been responded to.")
      );
    }

    await runInTransaction(async function updateStatusAndNotify(connection) {
      await connection.execute(
        "UPDATE connection_requests SET status = ? WHERE id = ?",
        [nextStatus, requestId]
      );

      if (nextStatus === "accepted") {
        const receiverName = await getDisplayName(connection, request.user.id);
        await createNotification(
          connection,
          connectionRequest.sender_id,
          "connection_accepted",
          receiverName + " accepted your collaboration request."
        );
      }
    });

    return response.status(200).json({
      success: true,
      data: {
        request: {
          id: requestId,
          status: nextStatus
        }
      }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle GET /api/connections to list all accepted connections for the signed-in user.
async function listAcceptedConnections(request, response, next) {
  try {
    const userId = request.user.id;

    const connections = await runQuery(
      `SELECT
         cr.id AS connectionId,
         CASE
           WHEN cr.sender_id = ? THEN cr.receiver_id
           ELSE cr.sender_id
         END AS peerUserId,
         sp.full_name AS fullName,
         d.name AS departmentName,
         sp.study_year AS studyYear,
         sp.availability AS availability,
         cr.created_at AS connectedSince
       FROM connection_requests cr
       JOIN student_profiles sp
         ON sp.user_id = CASE WHEN cr.sender_id = ? THEN cr.receiver_id ELSE cr.sender_id END
       JOIN departments d ON d.id = sp.department_id
       WHERE cr.status = 'accepted'
         AND (cr.sender_id = ? OR cr.receiver_id = ?)
         AND NOT EXISTS (
           SELECT 1 FROM blocked_users bu
           WHERE (bu.blocker_id = ? AND bu.blocked_id = sp.user_id)
              OR (bu.blocker_id = sp.user_id AND bu.blocked_id = ?)
         )
       ORDER BY sp.full_name ASC`,
      [userId, userId, userId, userId, userId, userId]
    );

    return response.status(200).json({
      success: true,
      data: {
        connections: connections
      }
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  sendConnectionRequest,
  listConnectionRequests,
  respondToConnectionRequest,
  listAcceptedConnections
};

