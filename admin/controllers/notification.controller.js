const Notification = require("../models/notification");

// Create a notification
exports.createNotification = async (req, res) => {
  try {
    const notification = new Notification(req.body);
    await notification.save();
    res.status(201).json(notification);
  } catch (error) {
    res.status(500).json({ message: "Failed to create notification", error });
  }
};

// Get notifications for a specific role
exports.getNotificationsByRole = async (req, res) => {
  try {
    const role = req.params.role; // e.g., 'admin'
    const notifications = await Notification.find({ for: role }).sort({
      createdAt: -1,
    });
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch notifications", error });
  }
};

// Mark as seen by a user
exports.markAsSeen = async (req, res) => {
  try {
    const { notificationId, userId } = req.body;
    const notification = await Notification.findById(notificationId);
    if (!notification)
      return res.status(404).json({ message: "Notification not found" });

    if (!notification.seenBy.includes(userId)) {
      notification.seenBy.push(userId);
      await notification.save();
    }

    res.json({ message: "Marked as seen", notification });
  } catch (error) {
    res.status(500).json({ message: "Failed to mark as seen", error });
  }
};

// Delete a notification
exports.deleteNotification = async (req, res) => {
  try {
    const deleted = await Notification.findByIdAndDelete(req.params.id);
    if (!deleted)
      return res.status(404).json({ message: "Notification not found" });
    res.json({ message: "Notification deleted" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete notification", error });
  }
};
