const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const StaffRegistration = require("../models/staffRegistration");
const StaffDetailsQuestion = require("../models/staffDetailsQuestion");
const StaffDetails = require("../models/staffDetails");
const { Staff } = require("../../models/models");
const { uploadToS3AsWebp, deleteFromS3 } = require("../../utils/s3");

// ─── Multer ──────────────────────────────────────────────────────────────────
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Only JPEG / PNG / WebP images are allowed"), false);
  },
});

// ─── Helpers ─────────────────────────────────────────────────────────────────
function generateToken() {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Generate a random 10-char alphanumeric password.
 */
function generatePassword() {
  return crypto.randomBytes(6).toString("hex"); // 12 hex chars → readable
}

/**
 * Find the highest numeric userId across all staff and return next+1.
 * Staff userIds are expected to be numeric strings e.g. "1001".
 * Falls back to "1001" if no staff exist yet.
 */
async function nextUserId() {
  const all = await Staff.find().select("userId").lean();
  const max = all.reduce((acc, s) => {
    const n = parseInt(s.userId, 10);
    return isNaN(n) ? acc : Math.max(acc, n);
  }, 1000);
  return String(max + 1);
}

// ─── POST /staff-registration/initiate ───────────────────────────────────────
// SuperAdmin creates a registration invitation
router.post("/initiate", async (req, res) => {
  try {
    const { initiatedBy } = req.body;
    if (!initiatedBy)
      return res.status(400).json({ error: "initiatedBy is required" });

    const token = generateToken();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const registration = await StaffRegistration.create({
      token,
      initiatedBy,
      expiresAt,
      registrationInitiatedDate: new Date(),
    });

    res.status(201).json({
      message: "Registration initiated",
      registrationId: registration._id,
      token,
      link: `/register/staff/${token}`,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to initiate registration" });
  }
});

// ─── GET /staff-registration/next-user-id ────────────────────────────────────
// Returns the next auto-generated userId so CreateStaffPage can pre-fill it.
router.get("/next-user-id", async (req, res) => {
  try {
    const id = await nextUserId();
    res.json({ nextUserId: id });
  } catch (err) {
    res.status(500).json({ error: "Failed to compute next userId" });
  }
});

// ─── GET /staff-registration/all ─────────────────────────────────────────────
router.get("/all", async (req, res) => {
  try {
    const registrations = await StaffRegistration.find()
      .populate("initiatedBy", "userName userId")
      .populate("createdStaffId", "userName userId role")
      .sort({ createdAt: -1 })
      .lean();
    res.json(registrations);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch registrations" });
  }
});

// Questions the registration form asks: those flagged "ask in registration
// form" (older questions without the flag count as asked), minus any whose
// "show only when…" trigger question is not itself asked – that trigger could
// never be answered on the form.
async function registrationQuestions() {
  const all = await StaffDetailsQuestion.find({
    askInRegistration: { $ne: false },
  })
    .sort({ questionNo: 1 })
    .lean();
  const ids = new Set(all.map((q) => String(q._id)));
  return all.filter(
    (q) =>
      !q.conditional?.triggerQuestionId ||
      ids.has(String(q.conditional.triggerQuestionId)),
  );
}

// ─── GET /staff-registration/token/:token ────────────────────────────────────
// Public – invitee fetches questions via token
router.get("/token/:token", async (req, res) => {
  try {
    const registration = await StaffRegistration.findOne({
      token: req.params.token,
    }).lean();

    if (!registration)
      return res.status(404).json({ error: "Invalid or expired link" });
    if (registration.status !== "pending") {
      return res.status(400).json({
        error: "This registration link has already been used",
        status: registration.status,
      });
    }
    if (registration.expiresAt && new Date() > registration.expiresAt) {
      return res.status(400).json({ error: "This link has expired" });
    }

    // Only return active questions sorted by questionNo
    // Only questions marked "ask in registration form" (legacy questions
    // without the flag are treated as asked).
    const questions = await registrationQuestions();

    res.json({ registration, questions });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch registration" });
  }
});

// ─── POST /staff-registration/upload-photo/:token ────────────────────────────
// Public – upload photo during form fill (converted to webp)
router.post(
  "/upload-photo/:token",
  upload.single("photo"),
  async (req, res) => {
    try {
      const registration = await StaffRegistration.findOne({
        token: req.params.token,
      });
      if (!registration) return res.status(404).json({ error: "Invalid link" });
      if (registration.status !== "pending")
        return res.status(400).json({ error: "Link already used" });
      if (!req.file) return res.status(400).json({ error: "No file uploaded" });

      // Delete old temp photo if re-uploading
      if (registration.tempPhotoUrl) {
        try {
          await deleteFromS3(registration.tempPhotoUrl);
        } catch (_) {}
      }

      const photoUrl = await uploadToS3AsWebp(req.file, {
        maxWidth: 800,
        quality: 85,
      });
      registration.tempPhotoUrl = photoUrl;
      await registration.save();

      res.json({ photoUrl });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message || "Photo upload failed" });
    }
  },
);

// ─── PUT /staff-registration/submit/:token ───────────────────────────────────
// Public – invitee submits the form
// Body: { submittedData: { userName, photoUrl? }, formAnswers: [] }
// NOTE: No role, no userId, no password – those are set by superAdmin at approval
router.put("/submit/:token", async (req, res) => {
  try {
    const { submittedData, formAnswers } = req.body;
    const registration = await StaffRegistration.findOne({
      token: req.params.token,
    });

    if (!registration) return res.status(404).json({ error: "Invalid link" });
    if (registration.status !== "pending")
      return res.status(400).json({ error: "Link already used" });
    if (registration.expiresAt && new Date() > registration.expiresAt) {
      return res.status(400).json({ error: "Link expired" });
    }

    // Keep only answers to questions that are part of the registration form,
    // so a crafted request cannot fill fields the form never asked.
    const asked = await registrationQuestions();
    const askedIds = new Set(asked.map((q) => String(q._id)));
    const cleanAnswers = (Array.isArray(formAnswers) ? formAnswers : []).filter(
      (a) => a && askedIds.has(String(a.questionId)),
    );

    registration.submittedData = submittedData;
    registration.formAnswers = cleanAnswers;
    registration.status = "submitted";
    registration.registrationSubmittedDate = new Date();
    registration.tempPhotoUrl = undefined;

    await registration.save();
    res.json({ message: "Registration submitted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to submit registration" });
  }
});

// ─── GET /staff-registration/:id ─────────────────────────────────────────────
router.get("/:id", async (req, res) => {
  try {
    const registration = await StaffRegistration.findById(req.params.id)
      .populate("initiatedBy", "userName userId")
      .populate("formAnswers.questionId")
      .lean();
    if (!registration) return res.status(404).json({ error: "Not found" });
    res.json(registration);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch registration" });
  }
});

// ─── PUT /staff-registration/:id/approve ─────────────────────────────────────
// SuperAdmin approves – provides role and optional workStartDate.
// userId = auto (prev_max + 1), password = auto-generated.
// Body: { role, workStartDate? }
router.put("/:id/approve", async (req, res) => {
  try {
    const { role, workStartDate } = req.body;
    if (!role)
      return res.status(400).json({ error: "role is required for approval" });

    const registration = await StaffRegistration.findById(req.params.id);
    if (!registration) return res.status(404).json({ error: "Not found" });
    if (registration.status !== "submitted") {
      return res
        .status(400)
        .json({ error: "Registration is not in submitted state" });
    }

    const { submittedData, formAnswers } = registration;

    // Auto-generate userId and password
    const userId = await nextUserId();
    const plainPassword = generatePassword();
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    const newStaff = await Staff.create({
      userId,
      userName: submittedData.userName,
      password: hashedPassword,
      role,
      isActive: true,
      workStartDate: workStartDate || undefined,
      profilePic: submittedData.photoUrl || "",
    });

    // Save form answers as StaffDetails — upsert so we never duplicate
    if (formAnswers && formAnswers.length > 0) {
      const details = await StaffDetails.findOneAndUpdate(
        { staffId: newStaff._id },
        { staffId: newStaff._id, details: formAnswers },
        { new: true, upsert: true },
      );
      await Staff.findByIdAndUpdate(newStaff._id, { details: details._id });
    }

    // Store generated credentials on the registration for the admin to see
    registration.status = "approved";
    registration.createdStaffId = newStaff._id;
    registration.generatedUserId = userId;
    registration.generatedPassword = plainPassword; // store plain for display once
    await registration.save();

    res.json({
      message: "Staff approved and account created",
      staff: { userId, userName: newStaff.userName, role },
      credentials: { userId, password: plainPassword },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Approval failed: " + err.message });
  }
});

// ─── PUT /staff-registration/:id/reject ──────────────────────────────────────
router.put("/:id/reject", async (req, res) => {
  try {
    const registration = await StaffRegistration.findById(req.params.id);
    if (!registration) return res.status(404).json({ error: "Not found" });
    if (!["submitted", "pending"].includes(registration.status)) {
      return res.status(400).json({ error: "Cannot reject at this stage" });
    }

    const photoUrl =
      registration.submittedData?.photoUrl || registration.tempPhotoUrl;
    if (photoUrl) {
      try {
        await deleteFromS3(photoUrl);
      } catch (_) {}
    }

    registration.status = "rejected";
    registration.rejectionReason = req.body.rejectionReason || "";
    await registration.save();

    res.json({ message: "Registration rejected" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Rejection failed" });
  }
});

// ─── DELETE /staff-registration/:id ──────────────────────────────────────────
router.delete("/:id", async (req, res) => {
  try {
    const registration = await StaffRegistration.findById(req.params.id);
    if (!registration) return res.status(404).json({ error: "Not found" });
    if (registration.status === "approved") {
      return res
        .status(400)
        .json({ error: "Cannot delete an approved registration" });
    }

    const photoUrl =
      registration.submittedData?.photoUrl || registration.tempPhotoUrl;
    if (photoUrl) {
      try {
        await deleteFromS3(photoUrl);
      } catch (_) {}
    }

    await StaffRegistration.findByIdAndDelete(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Delete failed" });
  }
});

// ─── GET /staff-registration/staff/all ───────────────────────────────────────
router.get("/staff/all", async (req, res) => {
  try {
    const staffList = await Staff.find()
      .select(
        "userId userName role isActive workStartDate workEndDate profilePic",
      )
      .lean();
    res.json(staffList);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch staff" });
  }
});

// ─── PUT /staff-registration/staff/:staffId/status ───────────────────────────
router.put("/staff/:staffId/status", async (req, res) => {
  try {
    const { isActive, workEndDate, workStartDate } = req.body;
    const update = {};
    if (isActive !== undefined) update.isActive = isActive;
    if (workEndDate !== undefined) update.workEndDate = workEndDate;
    if (workStartDate !== undefined) update.workStartDate = workStartDate;

    const updated = await Staff.findByIdAndUpdate(req.params.staffId, update, {
      new: true,
    }).select("userId userName role isActive workStartDate workEndDate");
    if (!updated) return res.status(404).json({ error: "Staff not found" });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Update failed" });
  }
});

// ─── GET /staff-registration/staff/:staffId/credentials ──────────────────────
// Get staff credentials (userId, hashed password meta) for the Credentials tab
router.get("/staff/:staffId/credentials", async (req, res) => {
  try {
    const staff = await Staff.findById(req.params.staffId)
      .select("userId userName isActive password")
      .lean();
    if (!staff) return res.status(404).json({ error: "Staff not found" });
    // Never send plain password – send masked indicator
    res.json({
      userId: staff.userId,
      userName: staff.userName,
      isActive: staff.isActive,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed" });
  }
});

// ─── PUT /staff-registration/staff/:staffId/credentials ──────────────────────
// SuperAdmin updates password and/or isActive for a staff member
// Body: { newPassword?, isActive? }
router.put("/staff/:staffId/credentials", async (req, res) => {
  try {
    const { newPassword, isActive } = req.body;
    const update = {};

    if (newPassword) {
      if (newPassword.length < 6)
        return res
          .status(400)
          .json({ error: "Password must be at least 6 chars" });
      update.password = await bcrypt.hash(newPassword, 10);
    }
    if (isActive !== undefined) update.isActive = isActive;

    const updated = await Staff.findByIdAndUpdate(req.params.staffId, update, {
      new: true,
    }).select("userId userName isActive");
    if (!updated) return res.status(404).json({ error: "Staff not found" });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Update failed" });
  }
});

module.exports = router;
