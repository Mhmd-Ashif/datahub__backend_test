const express = require("express");
const router = express.Router();
const feedbackService = require("../services/feedback.service");

// GET /website/feedback/public  — public, website display (active only)
// Registered before /:id routes to avoid param conflict
router.get("/public", async (req, res) => {
  try {
    const docs = await feedbackService.getPublic(req.query);
    res.json(docs);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// POST /website/feedback  — public, from website
router.post("/", async (req, res) => {
  try {
    const doc = await feedbackService.submit(req.body);
    res
      .status(201)
      .json({ message: "Thank you for your feedback!", id: doc._id });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// GET /website/feedback  — staff dashboard (all statuses, paginated)
router.get("/", async (req, res) => {
  try {
    const result = await feedbackService.getAll(req.query);
    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// PATCH /website/feedback/:id/status
router.patch("/:id/status", async (req, res) => {
  try {
    const doc = await feedbackService.updateStatus(
      req.params.id,
      req.body.status,
    );
    res.json(doc);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// DELETE /website/feedback/:id
router.delete("/:id", async (req, res) => {
  try {
    await feedbackService.remove(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

module.exports = router;
