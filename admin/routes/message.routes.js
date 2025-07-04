const express = require("express");
const router = express.Router();
const controller = require("../controllers/message.controller");

router.post("/", controller.sendMessage);
router.get("/:studentId", controller.getMessages);
router.get("/:userType/:userId", async (req, res) => {
  const { userType, userId } = req.params;

  try {
    const data = await controller.getMessagesForUser(userType, userId);
    res.json(data);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;

router.put("/:userType/:userId/:studentId/seen", async (req, res) => {
  const { userType, userId, studentId } = req.params;

  try {
    const result = await controller.markLastMessageSeen(
      userType,
      userId,
      studentId
    );
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post(
  "/last-seen-status",
  controller.wasLastNonStudentMessageSeenByStudent
);
