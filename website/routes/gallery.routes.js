const express = require("express");
const router = express.Router();
const multer = require("multer");
const galleryService = require("../services/gallery.service");

// ── Multer — memory storage, images only, 10 MB ───────────────────────────────
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "image/avif",
    ];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else
      cb(
        new Error("Only image files are allowed (JPEG, PNG, WebP, GIF, AVIF)"),
        false,
      );
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC ROUTES
// ─────────────────────────────────────────────────────────────────────────────

// GET /website/gallery/public/home
// Returns up to 8 items per category with showInHome: true, grouped by category
router.get("/public/home", async (req, res) => {
  try {
    const data = await galleryService.getHome();
    res.json(data);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// GET /website/gallery/public/gallery?category=
// Returns all showInGallery items, optionally filtered by category, grouped by category
router.get("/public/gallery", async (req, res) => {
  try {
    const data = await galleryService.getGallery(req.query);
    res.json(data);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// GET /website/gallery/public/categories
// Returns list of all distinct categories
router.get("/public/categories", async (req, res) => {
  try {
    const data = await galleryService.getCategories();
    res.json(data);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN / STAFF ROUTES
// ─────────────────────────────────────────────────────────────────────────────

// GET /website/gallery
// Paginated + filtered list for the dashboard
router.get("/", async (req, res) => {
  try {
    const result = await galleryService.getAll(req.query);
    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// POST /website/gallery
// Upload one image — multipart/form-data
// Fields: photo (file), category, title, showInHome, showInGallery, sortOrder
router.post("/", upload.single("photo"), async (req, res) => {
  try {
    const doc = await galleryService.upload(req.file, req.body);
    res.status(201).json(doc);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// PATCH /website/gallery/:id
// Update metadata only (category, title, showInHome, showInGallery, sortOrder)
router.patch("/:id", async (req, res) => {
  try {
    const doc = await galleryService.update(req.params.id, req.body);
    res.json(doc);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// DELETE /website/gallery/:id
// Deletes image from R2 and removes DB record
router.delete("/:id", async (req, res) => {
  try {
    await galleryService.remove(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// DELETE /website/gallery/bulk
// Body: { ids: ["id1","id2",...] }
router.delete("/bulk", async (req, res) => {
  try {
    const result = await galleryService.bulkRemove(req.body.ids);
    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

module.exports = router;
