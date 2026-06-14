const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const ParentCaseAccess = require("../models/parentCaseAccess");
const {
  Student,
  TemplateCaseRecord,
  Question,
} = require("../../models/models");

// ─────────────────────────────────────────────────────────────────────────────
// Helper: sort answers by title prefix then questionNo (matches existing logic)
// ─────────────────────────────────────────────────────────────────────────────
function sortAnswers(answers) {
  const getPrefix = (title) => parseInt((title || "").split(".")[0], 10) || 0;
  return [...answers].sort((a, b) => {
    const tA = getPrefix(a.questionId?.title);
    const tB = getPrefix(b.questionId?.title);
    if (tA !== tB) return tA - tB;
    return (a.questionId?.questionNo || 0) - (b.questionId?.questionNo || 0);
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /parent-case/students
// SuperAdmin: list all active students with their case + access status
// Supports: ?search=, ?hasCase=true|false, ?editEnabled=true|false, ?page=, ?limit=
// ─────────────────────────────────────────────────────────────────────────────
router.get("/students", async (req, res) => {
  try {
    const {
      search = "",
      hasCase = "",
      editEnabled = "",
      page = 1,
      limit = 15,
    } = req.query;

    // Build student filter — only non-archived
    const studentFilter = { archive: { $ne: true } };
    if (search) {
      studentFilter.$or = [
        { name: { $regex: search, $options: "i" } },
        { registerNo: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [students, total] = await Promise.all([
      Student.find(studentFilter)
        .select("name registerNo level gender profilePic")
        .sort({ name: 1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Student.countDocuments(studentFilter),
    ]);

    const studentIds = students.map((s) => s._id);

    // Fetch template case records for these students
    const cases = await TemplateCaseRecord.find({
      studentReference: { $in: studentIds },
    })
      .select("studentReference updatedAt")
      .lean();
    const caseMap = {};
    cases.forEach((c) => {
      caseMap[c.studentReference.toString()] = c;
    });

    // Fetch parent access docs
    const accesses = await ParentCaseAccess.find({
      studentId: { $in: studentIds },
    }).lean();
    const accessMap = {};
    accesses.forEach((a) => {
      accessMap[a.studentId.toString()] = a;
    });

    // Merge
    let result = students.map((s) => {
      const id = s._id.toString();
      return {
        ...s,
        templateCase: caseMap[id] || null,
        access: accessMap[id] || null,
      };
    });

    // Post-filter by hasCase / editEnabled
    if (hasCase === "true") result = result.filter((r) => r.templateCase);
    if (hasCase === "false") result = result.filter((r) => !r.templateCase);
    if (editEnabled === "true")
      result = result.filter((r) => r.access?.parentEditEnabled);
    if (editEnabled === "false")
      result = result.filter((r) => !r.access?.parentEditEnabled);

    res.json({
      students: result,
      total,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch students" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /parent-case/student/:studentId/case
// SuperAdmin: get the full TemplateCaseRecord for a student (view modal)
// ─────────────────────────────────────────────────────────────────────────────
router.get("/student/:studentId/case", async (req, res) => {
  try {
    const record = await TemplateCaseRecord.findOne({
      studentReference: req.params.studentId,
    })
      .populate({
        path: "answers.questionId",
        model: "Question",
      })
      .lean();

    if (!record) return res.json(null);

    // Sort answers same as existing frontend
    record.answers = sortAnswers(record.answers);
    res.json(record);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch case record" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /parent-case/student/:studentId/access
// SuperAdmin: create or get access doc for a student (generates token)
// ─────────────────────────────────────────────────────────────────────────────
router.post("/student/:studentId/access", async (req, res) => {
  try {
    let access = await ParentCaseAccess.findOne({
      studentId: req.params.studentId,
    });
    if (!access) {
      access = await ParentCaseAccess.create({
        studentId: req.params.studentId,
      });
    }
    res.json(access);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create access" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PUT /parent-case/student/:studentId/access
// SuperAdmin: toggle parentEditEnabled, update parentNote
// Body: { parentEditEnabled?, parentNote? }
// ─────────────────────────────────────────────────────────────────────────────
router.put("/student/:studentId/access", async (req, res) => {
  try {
    const { parentEditEnabled, parentNote } = req.body;

    // Upsert — create if it doesn't exist yet
    const access = await ParentCaseAccess.findOneAndUpdate(
      { studentId: req.params.studentId },
      {
        $set: {
          ...(parentEditEnabled !== undefined ? { parentEditEnabled } : {}),
          ...(parentNote !== undefined ? { parentNote } : {}),
        },
      },
      { new: true, upsert: true },
    );

    res.json(access);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update access" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /parent-case/token/:token
// PUBLIC — parent fetches their student's case record + questions via token
// Returns { student, record (nullable), questions, access }
// ─────────────────────────────────────────────────────────────────────────────
router.get("/token/:token", async (req, res) => {
  try {
    const access = await ParentCaseAccess.findOne({ token: req.params.token })
      .populate("studentId", "name registerNo level gender profilePic")
      .lean();

    if (!access) {
      return res.status(404).json({ error: "Invalid or expired link" });
    }

    if (!access.parentEditEnabled) {
      return res.status(403).json({
        error:
          "This form is currently not available. Please contact the school.",
        disabled: true,
        studentName: access.studentId?.name,
      });
    }

    // Fetch existing case record if any
    const record = await TemplateCaseRecord.findOne({
      studentReference: access.studentId._id,
    })
      .populate({ path: "answers.questionId", model: "Question" })
      .lean();

    if (record) {
      record.answers = sortAnswers(record.answers);
    }

    // Always return all templatecase questions so parent can fill even if no record exists
    const questions = await Question.find({
      branch: "templatecase",
      archieved: { $ne: true },
    })
      .sort({ title: 1, questionNo: 1 })
      .lean();

    // Sort questions same as existing logic (numeric title prefix)
    const getPrefix = (title) => parseInt((title || "").split(".")[0], 10) || 0;
    questions.sort((a, b) => {
      const tA = getPrefix(a.title);
      const tB = getPrefix(b.title);
      if (tA !== tB) return tA - tB;
      return a.questionNo - b.questionNo;
    });

    res.json({
      student: access.studentId,
      record: record || null,
      questions,
      access: {
        parentNote: access.parentNote,
        lastSubmittedAt: access.lastSubmittedAt,
        submissionCount: access.submissionCount,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load form" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PUT /parent-case/token/:token/submit
// PUBLIC — parent submits / updates the TemplateCaseRecord
// Body: { answers: [{ questionId, answer, reason? }] }
// ─────────────────────────────────────────────────────────────────────────────
router.put("/token/:token/submit", async (req, res) => {
  try {
    const access = await ParentCaseAccess.findOne({ token: req.params.token });

    if (!access) return res.status(404).json({ error: "Invalid link" });
    if (!access.parentEditEnabled) {
      return res.status(403).json({ error: "Form is currently closed" });
    }

    const { answers } = req.body;
    if (!answers || !Array.isArray(answers)) {
      return res.status(400).json({ error: "answers array is required" });
    }

    const studentId = access.studentId;

    // Find admin/staff ref to use — use a fixed "system" ref or just reuse existing record's ref
    const existing = await TemplateCaseRecord.findOne({
      studentReference: studentId,
    });

    if (existing) {
      // Update answers
      existing.answers = answers;
      existing.date = new Date();
      await existing.save();
    } else {
      // We need a staffReference to create — use a placeholder admin reference
      // In this flow the parent is submitting so we mark staffType as "Admin"
      // staffReference will be left null-ish — use the first admin found
      const { Admin } = require("../../models/models");
      const admin = await Admin.findOne().lean();
      if (!admin)
        return res.status(500).json({ error: "No admin found to reference" });

      await TemplateCaseRecord.create({
        studentReference: studentId,
        staffReference: admin._id,
        staffType: "Admin",
        answers,
        date: new Date(),
      });
    }

    // Update access tracking
    access.lastSubmittedAt = new Date();
    access.submissionCount = (access.submissionCount || 0) + 1;
    await access.save();

    res.json({ message: "Submitted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Submission failed: " + err.message });
  }
});

module.exports = router;
