const express = require("express");
const {
  createAnnouncement,
  getAnnouncements,
  getAllAnnouncementsForAdmin,
  getRecipients,
  getAudienceOptions,
  searchStudents,
  markAsSeen,
  deleteAnnouncement,
} = require("../services/announcement.service.js");
const { requireManager } = require("../../middlewares/requireAuth");

const router = express.Router();

const sendError = (res, error, fallback = 500) =>
  res.status(error.status || fallback).json({
    message: error.message,
    error: error.message,
  });

// ── Admin routes (admin + management roles only) ─────────────────────────────
router.post("/", requireManager, async (req, res) => {
  try {
    const announcement = await createAnnouncement(req.body);
    res.status(201).json(announcement);
  } catch (error) {
    sendError(res, error, 400);
  }
});

router.get("/admin", requireManager, async (req, res) => {
  try {
    res.json(await getAllAnnouncementsForAdmin());
  } catch (error) {
    sendError(res, error);
  }
});

// Suggestions while typing a student's name / register number
router.get("/student-suggestions", requireManager, async (req, res) => {
  try {
    res.json(await searchStudents(req.query.q, req.query.limit));
  } catch (error) {
    sendError(res, error);
  }
});

// Head-count for "All students"
router.get("/audience-options", requireManager, async (req, res) => {
  try {
    res.json(await getAudienceOptions());
  } catch (error) {
    sendError(res, error);
  }
});

// Who it was meant for, and who has / hasn't seen it
router.get("/:id/recipients", requireManager, async (req, res) => {
  try {
    res.json(await getRecipients(req.params.id));
  } catch (error) {
    sendError(res, error);
  }
});

router.delete("/:id", requireManager, async (req, res) => {
  try {
    await deleteAnnouncement(req.params.id);
    res.json({ message: "Announcement deleted successfully" });
  } catch (error) {
    sendError(res, error);
  }
});

// ── User routes (staff / parents) ────────────────────────────────────────────
router.get("/", async (req, res) => {
  try {
    const { userId, userType } = req.query;
    res.json(await getAnnouncements(userId, userType));
  } catch (error) {
    sendError(res, error);
  }
});

router.post("/:id/seen", async (req, res) => {
  try {
    res.json(await markAsSeen(req.params.id, req.body.userId));
  } catch (error) {
    sendError(res, error);
  }
});

module.exports = router;
