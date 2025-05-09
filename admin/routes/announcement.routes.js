const express = require("express");
const {
  createAnnouncement,
  getAnnouncements,
  getAllAnnouncementsForAdmin,
  markAsSeen,
  deleteAnnouncement,
} = require("../services/announcement.service.js");

const router = express.Router();

// Admin routes
router.post("/", async (req, res) => {
  try {
    const announcement = await createAnnouncement(req.body);
    res.status(201).json(announcement);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.get("/admin", async (req, res) => {
  try {
    const announcements = await getAllAnnouncementsForAdmin();
    res.json(announcements);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    await deleteAnnouncement(req.params.id);
    res.json({ message: "Announcement deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// User routes
router.get("/", async (req, res) => {
  try {
    const { userId, userType } = req.query;
    const announcements = await getAnnouncements(userId, userType);
    console.log("****************", announcements, "******************");
    res.json(announcements);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/:id/seen", async (req, res) => {
  try {
    const announcement = await markAsSeen(req.params.id, req.body.userId);
    res.json(announcement);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
