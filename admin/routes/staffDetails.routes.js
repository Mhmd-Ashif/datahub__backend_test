const express = require("express");
const { Staff } = require("../../models/models");
const StaffDetails = require("../models/staffDetails");
const StaffDetailsQuestion = require("../models/staffDetailsQuestion");

const router = express.Router();

router.post("/staff/:staffId/details", async (req, res) => {
  const { staffId } = req.params;
  const { details } = req.body; // array of { questionId, answer }

  try {
    const newDetails = await StaffDetails.create({ staffId, details });
    await Staff.findByIdAndUpdate(staffId, { details: newDetails._id });
    res.status(201).json(newDetails);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create details" });
  }
});

router.get("/staff/:staffId/details", async (req, res) => {
  try {
    const staffDetails = await StaffDetails.findOne({
      staffId: req.params.staffId,
    })
      .populate("details.questionId")
      .lean();

    res.json(staffDetails);
  } catch (err) {
    res.status(500).json({ error: "Failed to get details" });
  }
});

router.put("/staff/:staffId/details", async (req, res) => {
  const { details } = req.body;

  try {
    const updated = await StaffDetails.findOneAndUpdate(
      { staffId: req.params.staffId },
      { details },
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: "Update failed" });
  }
});

router.delete("/staff/:staffId/details", async (req, res) => {
  try {
    const deleted = await StaffDetails.findOneAndDelete({
      staffId: req.params.staffId,
    });
    await Staff.findByIdAndUpdate(req.params.staffId, {
      $unset: { details: "" },
    });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: "Delete failed" });
  }
});

// GET /staff-details-questions
router.get("/staff-details-questions", async (req, res) => {
  try {
    const questions = await StaffDetailsQuestion.find().lean();
    res.json(questions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch questions" });
  }
});

router.post("/create", async (req, res) => {
  try {
    const questions = await StaffDetailsQuestion.create(req.body);
    res.json(questions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create question" });
  }
});

module.exports = router;
