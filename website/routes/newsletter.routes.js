const express = require("express");
const router = express.Router();
const newsletterService = require("../services/newsletter.service");

// POST /website/newsletter  — public, from website
router.post("/", async (req, res) => {
  try {
    const doc = await newsletterService.subscribe(req.body);
    res.status(201).json({ message: "Subscribed successfully", id: doc._id });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// GET /website/newsletter  — staff dashboard
router.get("/", async (req, res) => {
  try {
    const result = await newsletterService.getAll(req.query);
    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// PATCH /website/newsletter/:id/status
router.patch("/:id/status", async (req, res) => {
  try {
    const doc = await newsletterService.updateStatus(
      req.params.id,
      req.body.status,
    );
    res.json(doc);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// DELETE /website/newsletter/:id
router.delete("/:id", async (req, res) => {
  try {
    await newsletterService.remove(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

module.exports = router;
