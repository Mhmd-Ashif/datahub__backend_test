const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const multer = require("multer");
const StaffDetails = require("../models/staffDetails");
const StaffDetailsQuestion = require("../models/staffDetailsQuestion");
const { Staff } = require("../../models/models");
const { uploadToS3AsWebp, deleteFromS3 } = require("../../utils/s3");
const {
  requireTab,
  requireTabOrSelf,
  requireSelf,
} = require("../../middlewares/requireAuth");

// Staff Management screens: the Super Admin (Admin collection) always, and any
// staff-collection user who was granted the "Staff Management" tab.
const requireAdmin = requireTab("staffManagement");
const requireAdminOrSelf = requireTabOrSelf("staffManagement");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Only image files are allowed"), false);
  },
});

// Wraps multer so upload errors (wrong type / too large) come back as JSON 400
const uploadPhoto = (req, res, next) =>
  upload.single("photo")(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    next();
  });

const MAX_ANSWER_LENGTH = 5000;
const MAX_ACCESS_DAYS = 365;

const isId = (v) => mongoose.isValidObjectId(v);
const idStr = (v) =>
  v && typeof v === "object" && v._id ? String(v._id) : String(v);
const clean = (s, max = 100) =>
  typeof s === "string" ? s.trim().slice(0, max) : "";

// ═════════════════════════════════════════════════════════════════════════════
// Helpers
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Derives the state of an edit-access grant.
 *   active    – open now, staff can edit
 *   expired   – was opened but the expiry time has passed without a submit
 *   submitted – staff already submitted; closed until admin enables again
 *   none      – never enabled / revoked
 */
function accessStatus(ea, now = new Date()) {
  if (ea && ea.enabled) {
    return ea.expiresAt && new Date(ea.expiresAt) > now ? "active" : "expired";
  }
  if (ea && ea.submittedAt) return "submitted";
  return "none";
}

/** Shape of the grant that is safe/useful to return to the client. */
function publicAccess(ea, now = new Date()) {
  const status = accessStatus(ea, now);
  return {
    status,
    canEdit: status === "active",
    allFields: !!ea?.allFields,
    fields: (ea?.fields || []).map(String),
    photo: !!ea?.photo,
    grantedAt: ea?.grantedAt || null,
    expiresAt: ea?.expiresAt || null,
    submittedAt: ea?.submittedAt || null,
    grantedBy: ea?.grantedBy || "",
  };
}

/** lastUpdatedAt falls back to the document creation time for legacy docs. */
function lastUpdatedOf(doc) {
  if (!doc) return { at: null, by: null, byName: "" };
  const at =
    doc.lastUpdatedAt ||
    (doc._id && doc._id.getTimestamp ? doc._id.getTimestamp() : null);
  return {
    at,
    by: doc.lastUpdatedBy || null,
    byName: doc.lastUpdatedByName || "",
  };
}

function answersMap(doc) {
  const map = {};
  (doc?.details || []).forEach((d) => {
    if (d.questionId) map[idStr(d.questionId)] = d.answer;
  });
  return map;
}

/** Normalises whatever the client sent into the string form used everywhere. */
function normaliseAnswer(q, v) {
  if (v === null || v === undefined) return "";
  if (Array.isArray(v)) return v.map(String).join(", ");
  if (q.type === "boolean") {
    if (v === true || String(v).toLowerCase() === "yes") return "Yes";
    if (v === false || String(v).toLowerCase() === "no") return "No";
    return String(v);
  }
  return String(v);
}

// ── Validation (mirrors the rules used by the staff registration form) ───────
function runValidations(value, validations = [], required = false) {
  const val = value ?? "";
  const empty = val === "";
  if (required && empty) return "This field is required.";
  if (empty) return null;

  for (const v of validations) {
    switch (v.rule) {
      case "required":
        break;
      case "minLength":
        if (val.length < Number(v.value))
          return v.message || `Must be at least ${v.value} characters.`;
        break;
      case "maxLength":
        if (val.length > Number(v.value))
          return v.message || `Must not exceed ${v.value} characters.`;
        break;
      case "minValue":
        if (Number(val) < Number(v.value))
          return v.message || `Must be at least ${v.value}.`;
        break;
      case "maxValue":
        if (Number(val) > Number(v.value))
          return v.message || `Must not exceed ${v.value}.`;
        break;
      case "integer":
        if (!Number.isInteger(Number(val)))
          return v.message || "Must be a whole number.";
        break;
      case "email":
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val))
          return v.message || "Enter a valid email address.";
        break;
      case "phone":
        if (!/^\+?[\d\s\-]{7,15}$/.test(val))
          return v.message || "Enter a valid phone number.";
        break;
      case "url":
        try {
          new URL(val);
        } catch {
          return v.message || "Enter a valid URL.";
        }
        break;
      case "pattern":
        try {
          if (!new RegExp(v.value).test(val))
            return v.message || "Does not match required format.";
        } catch {
          /* ignore bad regex */
        }
        break;
      case "noSpecialChars":
        if (/[^a-zA-Z0-9\s]/.test(val))
          return v.message || "No special characters allowed.";
        break;
      default:
        break;
    }
  }
  return null;
}

function isVisible(q, answers) {
  if (!q.conditional?.triggerQuestionId) return true;
  const { triggerQuestionId, operator, triggerValue } = q.conditional;
  const av = String(answers[idStr(triggerQuestionId)] ?? "");
  const tv = String(triggerValue ?? "");
  switch (operator) {
    case "equals":
      return av.trim().toLowerCase() === tv.trim().toLowerCase();
    case "notEquals":
      return av.trim().toLowerCase() !== tv.trim().toLowerCase();
    case "contains":
      return av.toLowerCase().includes(tv.toLowerCase());
    case "notContains":
      return !av.toLowerCase().includes(tv.toLowerCase());
    case "answered":
      return av.trim() !== "";
    case "notAnswered":
      return av.trim() === "";
    default:
      return true;
  }
}

/** Validates a single (already normalised) answer for a question. */
function validateAnswer(q, value) {
  if (value.length > MAX_ANSWER_LENGTH) return "Answer is too long.";
  if (value !== "") {
    if (q.type === "boolean" && !["Yes", "No"].includes(value))
      return "Choose Yes or No.";
    if (q.type === "multiple" && !(q.options || []).includes(value))
      return "Choose one of the listed options.";
    if (q.type === "number" && Number.isNaN(Number(value)))
      return "Enter a valid number.";
    if (q.type === "date" && Number.isNaN(Date.parse(value)))
      return "Enter a valid date.";
  }
  return runValidations(value, q.validations, q.required);
}

/** Stamps "last updated" and makes sure the Staff -> details link exists. */
async function touchDetails(staffId, by, byName) {
  const doc = await StaffDetails.findOneAndUpdate(
    { staffId },
    {
      $set: {
        lastUpdatedAt: new Date(),
        lastUpdatedBy: by,
        lastUpdatedByName: clean(byName),
      },
    },
    { new: true, upsert: true },
  );
  await Staff.findByIdAndUpdate(staffId, { details: doc._id });
  return doc;
}

/** Everything the profile modal needs, for both the staff and admin views. */
async function buildProfile(staffId) {
  const staff = await Staff.findById(staffId)
    .select("userId userName role isActive workStartDate profilePic")
    .lean();
  if (!staff) return null;
  const [doc, questions] = await Promise.all([
    StaffDetails.findOne({ staffId }).lean(),
    StaffDetailsQuestion.find().sort({ questionNo: 1 }).lean(),
  ]);
  const now = new Date();
  const lu = lastUpdatedOf(doc);
  return {
    staff,
    questions,
    answers: answersMap(doc),
    editAccess: publicAccess(doc?.editAccess, now),
    lastUpdatedAt: lu.at,
    lastUpdatedBy: lu.by,
    lastUpdatedByName: lu.byName,
    serverTime: now,
  };
}

// ═════════════════════════════════════════════════════════════════════════════
// Questions
// ═════════════════════════════════════════════════════════════════════════════

// ── GET /staff-details/staff-details-questions ───────────────────────────────
// List questions with search / type filter / sort / pagination
router.get("/staff-details-questions", requireAdmin, async (req, res) => {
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
    // search text is matched literally (never interpreted as a pattern)
    if (search)
      filter.question = {
        $regex: String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i",
      };
    if (type) filter.type = type;
    const sortField = ["questionNo", "question", "type", "createdAt"].includes(
      sort,
    )
      ? sort
      : "questionNo";
    const sortDir = order === "desc" ? -1 : 1;
    // _id as a tie-breaker keeps the order identical from page to page, even
    // when several questions share (or lack) a question number
    const sortSpec = { [sortField]: sortDir, _id: 1 };
    const skip = (Number(page) - 1) * Number(limit);
    const [questions, total] = await Promise.all([
      StaffDetailsQuestion.find(filter)
        .sort(sortSpec)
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
router.post("/create", requireAdmin, async (req, res) => {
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
router.put("/question/:id", requireAdmin, async (req, res) => {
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
router.delete("/question/:id", requireAdmin, async (req, res) => {
  try {
    const deleted = await StaffDetailsQuestion.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Not found" });
    await StaffDetails.updateMany(
      {},
      {
        $pull: {
          details: { questionId: deleted._id },
          "editAccess.fields": deleted._id,
        },
      },
    );
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete question" });
  }
});

// ═════════════════════════════════════════════════════════════════════════════
// Staff list (super admin → Staff Management → Staff Details)
// ═════════════════════════════════════════════════════════════════════════════

// ── GET /staff-details/all ───────────────────────────────────────────────────
// List all staff with details – search / role / isActive / sort / pagination.
// Each row also carries the edit-access state and the last-updated time.
router.get("/all", requireAdmin, async (req, res) => {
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

    const now = new Date();
    const rows = staffList.map((s) => {
      const lu = lastUpdatedOf(s.details);
      return {
        ...s,
        editAccess: publicAccess(s.details?.editAccess, now),
        lastUpdatedAt: lu.at,
        lastUpdatedBy: lu.by,
        lastUpdatedByName: lu.byName,
      };
    });

    res.json({
      staffList: rows,
      total,
      page: Number(page),
      limit: Number(limit),
      serverTime: now,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch staff list" });
  }
});

// ═════════════════════════════════════════════════════════════════════════════
// Per-staff details (admin)
// ═════════════════════════════════════════════════════════════════════════════

// ── GET /staff-details/staff/:staffId/profile ────────────────────────────────
// Used by the profile modal (staff views their own, admin views anyone's)
router.get("/staff/:staffId/profile", requireAdminOrSelf, async (req, res) => {
  try {
    if (!isId(req.params.staffId))
      return res.status(400).json({ error: "Invalid staff id" });
    const profile = await buildProfile(req.params.staffId);
    if (!profile) return res.status(404).json({ error: "Staff not found" });
    res.json(profile);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load profile" });
  }
});

// ── GET /staff-details/staff/:staffId/details ────────────────────────────────
router.get("/staff/:staffId/details", requireAdmin, async (req, res) => {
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
router.post("/staff/:staffId/details", requireAdmin, async (req, res) => {
  try {
    const newD = await StaffDetails.create({
      staffId: req.params.staffId,
      details: req.body.details,
      lastUpdatedAt: new Date(),
      lastUpdatedBy: "admin",
      lastUpdatedByName: req.auth.name,
    });
    await Staff.findByIdAndUpdate(req.params.staffId, { details: newD._id });
    res.status(201).json(newD);
  } catch (err) {
    res.status(500).json({ error: "Failed to create details" });
  }
});

// ── PUT /staff-details/staff/:staffId/details ────────────────────────────────
// Admin edit. Leaves any edit-access grant untouched.
router.put("/staff/:staffId/details", requireAdmin, async (req, res) => {
  try {
    if (!Array.isArray(req.body.details))
      return res.status(400).json({ error: "details must be an array" });
    const updated = await StaffDetails.findOneAndUpdate(
      { staffId: req.params.staffId },
      {
        $set: {
          details: req.body.details,
          lastUpdatedAt: new Date(),
          lastUpdatedBy: "admin",
          lastUpdatedByName: req.auth.name,
        },
      },
      { new: true, upsert: true },
    );
    await Staff.findByIdAndUpdate(req.params.staffId, { details: updated._id });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: "Update failed" });
  }
});

// ── DELETE /staff-details/staff/:staffId/details ─────────────────────────────
router.delete("/staff/:staffId/details", requireAdmin, async (req, res) => {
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
// Admin: replace profile photo – deletes old R2 object first
router.post(
  "/staff/:staffId/upload-photo",
  requireAdmin,
  uploadPhoto,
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
      await touchDetails(staff._id, "admin", req.auth.name);
      res.json({ message: "Photo updated", profilePic: photoUrl });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message || "Photo upload failed" });
    }
  },
);

// ── DELETE /staff-details/staff/:staffId/photo ───────────────────────────────
router.delete("/staff/:staffId/photo", requireAdmin, async (req, res) => {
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
    await touchDetails(staff._id, "admin", req.auth.name);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: "Photo delete failed" });
  }
});

// ═════════════════════════════════════════════════════════════════════════════
// Edit access (super admin grants, staff submits once)
// ═════════════════════════════════════════════════════════════════════════════

// ── PUT /staff-details/staff/:staffId/edit-access ────────────────────────────
// Super admin opens an edit window.
// body: { allFields: bool, fields: [questionId], photo: bool,
//         expiresAt: ISO date string }
router.put("/staff/:staffId/edit-access", requireAdmin, async (req, res) => {
  try {
    const { staffId } = req.params;
    if (!isId(staffId))
      return res.status(400).json({ error: "Invalid staff id" });
    const staff = await Staff.findById(staffId).select("_id").lean();
    if (!staff) return res.status(404).json({ error: "Staff not found" });

    const now = new Date();
    const expiresAt = new Date(req.body.expiresAt);
    if (Number.isNaN(expiresAt.getTime()))
      return res.status(400).json({ error: "A valid expiry is required" });
    if (expiresAt <= now)
      return res.status(400).json({ error: "Expiry must be in the future" });
    if (expiresAt - now > MAX_ACCESS_DAYS * 86400000)
      return res.status(400).json({
        error: `Expiry cannot be more than ${MAX_ACCESS_DAYS} days away`,
      });

    const allFields = req.body.allFields === true;
    const photo = allFields ? true : req.body.photo === true;
    let fields = [];
    if (!allFields) {
      const requested = Array.isArray(req.body.fields)
        ? [...new Set(req.body.fields.map(String))].filter(isId)
        : [];
      if (requested.length) {
        const found = await StaffDetailsQuestion.find({
          _id: { $in: requested },
        })
          .select("_id")
          .lean();
        fields = found.map((q) => q._id);
      }
      if (!fields.length && !photo)
        return res.status(400).json({
          error: "Select at least one field, the photo, or all fields",
        });
    }

    const doc = await StaffDetails.findOneAndUpdate(
      { staffId },
      {
        $set: {
          editAccess: {
            enabled: true,
            allFields,
            fields,
            photo,
            grantedAt: now,
            expiresAt,
            grantedBy: req.auth.name,
            submittedAt: null,
          },
        },
      },
      { new: true, upsert: true },
    );
    await Staff.findByIdAndUpdate(staffId, { details: doc._id });
    res.json({ editAccess: publicAccess(doc.editAccess, now) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to enable edit access" });
  }
});

// ── DELETE /staff-details/staff/:staffId/edit-access ─────────────────────────
// Super admin closes the window before it expires / before the staff submits
router.delete("/staff/:staffId/edit-access", requireAdmin, async (req, res) => {
  try {
    if (!isId(req.params.staffId))
      return res.status(400).json({ error: "Invalid staff id" });
    await StaffDetails.updateOne(
      { staffId: req.params.staffId },
      { $set: { editAccess: { enabled: false } } },
    );
    res.json({ revoked: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to revoke edit access" });
  }
});

// ── POST /staff-details/staff/:staffId/self-update ───────────────────────────
// Staff submits their changes. multipart/form-data:
//   answers – JSON object { [questionId]: value } with ONLY the fields changed
//   photo   – optional image file (only if the grant includes the photo)
// Allowed exactly once per grant: the window closes as part of the same
// atomic write that saves the answers.
router.post(
  "/staff/:staffId/self-update",
  requireSelf,
  uploadPhoto,
  async (req, res) => {
    let newPhotoUrl = null;
    try {
      const { staffId } = req.params;
      if (!isId(staffId))
        return res.status(400).json({ error: "Invalid staff id" });

      const now = new Date();
      const doc = await StaffDetails.findOne({ staffId }).lean();
      const status = accessStatus(doc?.editAccess, now);
      if (status !== "active")
        return res.status(403).json({
          error:
            status === "submitted"
              ? "You have already submitted your changes."
              : status === "expired"
                ? "The edit window has expired."
                : "Editing is not enabled for your profile.",
          status,
        });
      const ea = doc.editAccess;

      // ── parse answers ──
      let incoming = {};
      if (req.body.answers) {
        try {
          incoming = JSON.parse(req.body.answers);
        } catch {
          return res.status(400).json({ error: "Invalid answers payload" });
        }
        if (
          !incoming ||
          typeof incoming !== "object" ||
          Array.isArray(incoming)
        )
          return res.status(400).json({ error: "Invalid answers payload" });
      }
      const incomingIds = Object.keys(incoming);

      // ── permission check ──
      const questions = await StaffDetailsQuestion.find().lean();
      const qById = new Map(questions.map((q) => [String(q._id), q]));
      const allowed = ea.allFields
        ? new Set(qById.keys())
        : new Set((ea.fields || []).map(String));

      const forbidden = incomingIds.filter(
        (id) => !allowed.has(id) || !qById.has(id),
      );
      if (forbidden.length)
        return res
          .status(403)
          .json({ error: "You are not allowed to edit one or more fields." });
      if (req.file && !(ea.allFields || ea.photo))
        return res
          .status(403)
          .json({ error: "You are not allowed to change the photo." });
      if (!incomingIds.length && !req.file)
        return res.status(400).json({ error: "Nothing to submit." });

      // ── validate (against the merged answer set, so conditionals work) ──
      const merged = answersMap(doc);
      const normalised = {};
      for (const id of incomingIds) {
        normalised[id] = normaliseAnswer(qById.get(id), incoming[id]);
        merged[id] = normalised[id];
      }
      // Every editable, visible field is checked (not only the ones sent), so a
      // required field that becomes visible via a conditional can't be skipped.
      const errors = {};
      for (const id of allowed) {
        const q = qById.get(id);
        if (!q || !isVisible(q, merged)) continue;
        const value = Object.prototype.hasOwnProperty.call(normalised, id)
          ? normalised[id]
          : normaliseAnswer(q, merged[id]);
        const msg = validateAnswer(q, value);
        if (msg) errors[id] = msg;
      }
      if (Object.keys(errors).length)
        return res.status(422).json({
          error: "Please fix the highlighted fields.",
          fieldErrors: errors,
        });

      // ── photo ──
      if (req.file) {
        newPhotoUrl = await uploadToS3AsWebp(req.file, {
          maxWidth: 800,
          quality: 85,
        });
      }

      // ── build the new details array (unchanged answers are preserved) ──
      const details = (doc.details || [])
        .filter((d) => d.questionId)
        .map((d) => ({
          questionId: d.questionId,
          answer: Object.prototype.hasOwnProperty.call(
            normalised,
            idStr(d.questionId),
          )
            ? normalised[idStr(d.questionId)]
            : d.answer,
        }));
      const present = new Set(details.map((d) => idStr(d.questionId)));
      for (const id of incomingIds) {
        if (!present.has(id))
          details.push({ questionId: id, answer: normalised[id] });
      }

      // ── atomic claim: only succeeds while the window is still open ──
      const claimed = await StaffDetails.findOneAndUpdate(
        {
          _id: doc._id,
          "editAccess.enabled": true,
          "editAccess.expiresAt": { $gt: new Date() },
        },
        {
          $set: {
            details,
            "editAccess.enabled": false,
            "editAccess.submittedAt": new Date(),
            lastUpdatedAt: new Date(),
            lastUpdatedBy: "staff",
            lastUpdatedByName: req.auth.name,
          },
        },
        { new: true },
      );
      if (!claimed) {
        if (newPhotoUrl) {
          try {
            await deleteFromS3(newPhotoUrl);
          } catch (_) {}
        }
        return res.status(409).json({
          error: "The edit window is no longer open. Nothing was saved.",
        });
      }

      // ── commit photo ──
      if (newPhotoUrl) {
        const staff = await Staff.findById(staffId);
        const oldPhoto = staff?.profilePic;
        if (staff) {
          staff.profilePic = newPhotoUrl;
          await staff.save();
        }
        if (oldPhoto) {
          try {
            await deleteFromS3(oldPhoto);
          } catch (_) {}
        }
      }

      res.json(await buildProfile(staffId));
    } catch (err) {
      console.error(err);
      if (newPhotoUrl) {
        try {
          await deleteFromS3(newPhotoUrl);
        } catch (_) {}
      }
      res.status(500).json({ error: "Failed to save your changes" });
    }
  },
);

module.exports = router;
// exposed for unit tests only
module.exports._test = {
  accessStatus,
  publicAccess,
  validateAnswer,
  isVisible,
  normaliseAnswer,
};
