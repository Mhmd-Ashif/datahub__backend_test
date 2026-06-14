const express = require("express");
const router = express.Router();
const multer = require("multer");
const StaffDetails = require("../models/staffDetails");
const StaffDetailsQuestion = require("../models/staffDetailsQuestion");
const { Staff } = require("../../models/models");
const { uploadToS3AsWebp, deleteFromS3 } = require("../../utils/s3");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Only image files are allowed"), false);
  },
});

// ── GET /staff-details/staff-details-questions ───────────────────────────────
// List questions with search / type filter / sort / pagination
router.get("/staff-details-questions", async (req, res) => {
  try {
    const {
      search = "",
      type = "",
      sort = "questionNo",
      order = "asc",
      page = 1,
      limit = 20,
    } = req.query;
    const filter = {};
    if (search) filter.question = { $regex: search, $options: "i" };
    if (type) filter.type = type;
    const sortDir = order === "desc" ? -1 : 1;
    const skip = (Number(page) - 1) * Number(limit);
    const [questions, total] = await Promise.all([
      StaffDetailsQuestion.find(filter)
        .sort({ [sort]: sortDir })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      StaffDetailsQuestion.countDocuments(filter),
    ]);
    res.json({ questions, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch questions" });
  }
});

// ── POST /staff-details/create ───────────────────────────────────────────────
router.post("/create", async (req, res) => {
  try {
    if (req.body.questionNo === undefined || req.body.questionNo === null) {
      const last = await StaffDetailsQuestion.findOne()
        .sort({ questionNo: -1 })
        .lean();
      req.body.questionNo = last ? last.questionNo + 1 : 1;
    }
    const question = await StaffDetailsQuestion.create(req.body);
    res.status(201).json(question);
  } catch (err) {
    res.status(500).json({ error: "Failed to create question" });
  }
});

// ── PUT /staff-details/question/:id ─────────────────────────────────────────
router.put("/question/:id", async (req, res) => {
  try {
    const updated = await StaffDetailsQuestion.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true },
    );
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: "Failed to update question" });
  }
});

// ── DELETE /staff-details/question/:id ──────────────────────────────────────
router.delete("/question/:id", async (req, res) => {
  try {
    const deleted = await StaffDetailsQuestion.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Not found" });
    await StaffDetails.updateMany(
      {},
      { $pull: { details: { questionId: deleted._id } } },
    );
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete question" });
  }
});

// ── GET /staff-details/all ───────────────────────────────────────────────────
// List all staff with details – search / role / isActive / sort / pagination
router.get("/all", async (req, res) => {
  try {
    const {
      search = "",
      role = "",
      isActive = "",
      sort = "userName",
      order = "asc",
      page = 1,
      limit = 12,
    } = req.query;
    const filter = {};
    if (search)
      filter.$or = [
        { userName: { $regex: search, $options: "i" } },
        { userId: { $regex: search, $options: "i" } },
      ];
    if (role) filter.role = role;
    if (isActive !== "") filter.isActive = isActive === "true";
    const sortDir = order === "desc" ? -1 : 1;
    const skip = (Number(page) - 1) * Number(limit);
    const [staffList, total] = await Promise.all([
      Staff.find(filter)
        .select(
          "userId userName role isActive workStartDate workEndDate profilePic details",
        )
        .sort({ [sort]: sortDir })
        .skip(skip)
        .limit(Number(limit))
        .populate({
          path: "details",
          populate: {
            path: "details.questionId",
            model: "StaffDetailsQuestion",
          },
        })
        .lean(),
      Staff.countDocuments(filter),
    ]);
    res.json({ staffList, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch staff list" });
  }
});

// ── GET /staff-details/staff/:staffId/details ────────────────────────────────
router.get("/staff/:staffId/details", async (req, res) => {
  try {
    const d = await StaffDetails.findOne({ staffId: req.params.staffId })
      .populate("details.questionId")
      .lean();
    res.json(d);
  } catch (err) {
    res.status(500).json({ error: "Failed" });
  }
});

// ── POST /staff-details/staff/:staffId/details ───────────────────────────────
router.post("/staff/:staffId/details", async (req, res) => {
  try {
    const newD = await StaffDetails.create({
      staffId: req.params.staffId,
      details: req.body.details,
    });
    await Staff.findByIdAndUpdate(req.params.staffId, { details: newD._id });
    res.status(201).json(newD);
  } catch (err) {
    res.status(500).json({ error: "Failed to create details" });
  }
});

// ── PUT /staff-details/staff/:staffId/details ────────────────────────────────
router.put("/staff/:staffId/details", async (req, res) => {
  try {
    const updated = await StaffDetails.findOneAndUpdate(
      { staffId: req.params.staffId },
      { details: req.body.details },
      { new: true, upsert: true },
    );
    await Staff.findByIdAndUpdate(req.params.staffId, { details: updated._id });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: "Update failed" });
  }
});

// ── DELETE /staff-details/staff/:staffId/details ─────────────────────────────
router.delete("/staff/:staffId/details", async (req, res) => {
  try {
    await StaffDetails.findOneAndDelete({ staffId: req.params.staffId });
    await Staff.findByIdAndUpdate(req.params.staffId, {
      $unset: { details: "" },
    });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: "Delete failed" });
  }
});

// ── POST /staff-details/staff/:staffId/upload-photo ──────────────────────────
// Replace profile photo – deletes old R2 object first
router.post(
  "/staff/:staffId/upload-photo",
  upload.single("photo"),
  async (req, res) => {
    try {
      const staff = await Staff.findById(req.params.staffId);
      if (!staff) return res.status(404).json({ error: "Staff not found" });
      if (!req.file) return res.status(400).json({ error: "No file uploaded" });
      if (staff.profilePic) {
        try {
          await deleteFromS3(staff.profilePic);
        } catch (_) {}
      }
      const photoUrl = await uploadToS3AsWebp(req.file, {
        maxWidth: 800,
        quality: 85,
      });
      staff.profilePic = photoUrl;
      await staff.save();
      res.json({ message: "Photo updated", profilePic: photoUrl });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message || "Photo upload failed" });
    }
  },
);

// ── DELETE /staff-details/staff/:staffId/photo ───────────────────────────────
router.delete("/staff/:staffId/photo", async (req, res) => {
  try {
    const staff = await Staff.findById(req.params.staffId);
    if (!staff) return res.status(404).json({ error: "Staff not found" });
    if (staff.profilePic) {
      try {
        await deleteFromS3(staff.profilePic);
      } catch (_) {}
    }
    staff.profilePic = "";
    await staff.save();
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: "Photo delete failed" });
  }
});

module.exports = router;
