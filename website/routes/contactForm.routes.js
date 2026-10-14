const express = require("express");
const router = express.Router();
const contactFormService = require("../services/contactForm.service");

// POST /website/contact  — public, from website
router.post("/", async (req, res) => {
  try {
    const doc = await contactFormService.submit({
      ...req.body,
      source: req.body.source || req.get("origin") || "website",
    });
    res
      .status(201)
      .json({
        message: "Message received. We will get back to you soon.",
        id: doc._id,
      });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// GET /website/contact  — staff dashboard
router.get("/", async (req, res) => {
  try {
    const result = await contactFormService.getAll(req.query);
    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// PATCH /website/contact/:id/read
router.patch("/:id/read", async (req, res) => {
  try {
    const doc = await contactFormService.markRead(
      req.params.id,
      req.body.isRead,
    );
    res.json(doc);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// DELETE /website/contact/:id
router.delete("/:id", async (req, res) => {
  try {
    await contactFormService.remove(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

module.exports = router;
