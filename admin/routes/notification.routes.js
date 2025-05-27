const express = require("express");
const router = express.Router();
const controller = require("../controllers/notification.controller");

router.post("/", controller.createNotification);
router.get("/:role", controller.getNotificationsByRole); // Get all for role
router.post("/seen", controller.markAsSeen); // Mark as seen
router.delete("/:id", controller.deleteNotification); // Delete

module.exports = router;
