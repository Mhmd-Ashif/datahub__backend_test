const mongoose = require("mongoose");
const crypto = require("crypto");

/**
 * ParentCaseAccess
 * One document per student.
 * - token        : unique URL token for the public parent link
 * - parentEditEnabled : admin toggle — when false the link renders read-only / 403
 * - lastSubmittedAt   : timestamp of parent's last form submission
 * - submissionCount   : how many times parent has submitted
 */
const ParentCaseAccessSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      unique: true,
    },
    token: {
      type: String,
      required: true,
      unique: true,
      default: () => crypto.randomBytes(32).toString("hex"),
    },
    parentEditEnabled: {
      type: Boolean,
      default: false,
    },
    lastSubmittedAt: {
      type: Date,
    },
    submissionCount: {
      type: Number,
      default: 0,
    },
    // Admin can store a note visible to parent at top of form
    parentNote: {
      type: String,
      default: "",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("ParentCaseAccess", ParentCaseAccessSchema);
