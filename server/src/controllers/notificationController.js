const { runQuery } = require("../configuration/databaseConnection");
const { ApplicationError } = require("../utilities/applicationError");

// Handle GET /api/notifications to list recent notifications and unread count for the signed-in user.
async function listNotifications(request, response, next) {
  try {
    const userId = request.user.id;

    const notifications = await runQuery(
      `SELECT
         id,
         type,
         message,
         is_read AS isRead,
         created_at AS createdAt
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC, id DESC
       LIMIT 50`,
      [userId]
    );

    const unreadRows = await runQuery(
      "SELECT COUNT(*) AS unreadCount FROM notifications WHERE user_id = ? AND is_read = FALSE",
      [userId]
    );

    return response.status(200).json({
      success: true,
      data: {
        notifications: notifications.map(function formatItem(item) {
          return {
            ...item,
            isRead: Boolean(item.isRead)
          };
        }),
        unreadCount: Number(unreadRows[0].unreadCount) || 0
      }
    });
  } catch (error) {
    return next(error);
  }
}

// Handle PATCH /api/notifications/:id/read so only the owner can mark their notification as read.
async function markNotificationAsRead(request, response, next) {
  try {
    const notificationId = Number(request.params.id);
    const userId = request.user.id;

    const existingRows = await runQuery(
      "SELECT id, user_id FROM notifications WHERE id = ? LIMIT 1",
      [notificationId]
    );

    if (existingRows.length === 0) {
      return next(new ApplicationError(404, "Notification not found."));
    }

    if (existingRows[0].user_id !== userId) {
      return next(
        new ApplicationError(403, "You can only update your own notifications.")
      );
    }

    await runQuery(
      "UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?",
      [notificationId, userId]
    );

    return response.status(200).json({
      success: true,
      data: {
        id: notificationId,
        isRead: true
      }
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listNotifications,
  markNotificationAsRead
};

