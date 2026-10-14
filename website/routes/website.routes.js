const express = require("express");
const router = express.Router();
const cors = require("cors");

const contactFormRoutes = require("./contactForm.routes");
const newsletterRoutes = require("./newsletter.routes");
const feedbackRoutes = require("./feedback.routes");
const galleryRoutes = require("./gallery.routes");

// ─────────────────────────────────────────────────────────────────────────────
// CORS — reads WEBSITE_ALLOWED_CORS (comma-separated origins from .env)
// Applied to this entire /api/website router only.
// ─────────────────────────────────────────────────────────────────────────────
const websiteOrigins = process.env.WEBSITE_ALLOWED_CORS
  ? process.env.WEBSITE_ALLOWED_CORS.split(",")
      .map((o) => o.trim())
      .filter(Boolean)
  : [];

const websiteCors = cors({
  origin: (origin, cb) => {
    if (
      !origin ||
      websiteOrigins.length === 0 ||
      websiteOrigins.includes(origin)
    ) {
      cb(null, true);
    } else {
      cb(
        new Error(`Origin ${origin} is not allowed by the website CORS policy`),
      );
    }
  },
  methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
});

router.use(websiteCors);
router.options("*", websiteCors);

// ─────────────────────────────────────────────────────────────────────────────
// Mount sub-routers
// Public endpoints live inside each sub-router under /public/* paths.
// All admin/staff endpoints are also in the sub-routers.
// ─────────────────────────────────────────────────────────────────────────────
router.use("/contact", contactFormRoutes);
router.use("/newsletter", newsletterRoutes);
router.use("/feedback", feedbackRoutes);
router.use("/gallery", galleryRoutes);

module.exports = router;
