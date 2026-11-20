const mongoose = require("mongoose");

/**
 * Edit-access grant. A super admin opens a one-time, time-limited window in
 * which the staff member may change selected fields (and/or the photo).
 *
 *   enabled     – true while the window is open (set false on submit / revoke)
 *   allFields   – true = every question + photo may be edited
 *   fields      – question ids the staff may edit (ignored when allFields)
 *   photo       – staff may replace the profile photo (ignored when allFields)
 *   grantedAt   – when the admin opened the window
 *   expiresAt   – window closes automatically at this time
 *   submittedAt – set when the staff submits; the window is closed for good
 *                 until the admin enables it again
 */
const EditAccessSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: false },
    allFields: { type: Boolean, default: false },
    fields: [
      { type: mongoose.Schema.Types.ObjectId, ref: "StaffDetailsQuestion" },
    ],
    photo: { type: Boolean, default: false },
    grantedAt: Date,
    expiresAt: Date,
    grantedBy: String,
    submittedAt: Date,
  },
  { _id: false },
);

const StaffDetailsSchema = new mongoose.Schema({
  staffId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Staff",
    required: true,
  },
  details: [
    {
      questionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "StaffDetailsQuestion",
      },
      answer: mongoose.Schema.Types.Mixed, // allows text, boolean, array etc.
    },
  ],
  editAccess: { type: EditAccessSchema, default: () => ({}) },
  // Last time the details or photo were changed, and by whom
  lastUpdatedAt: Date,
  lastUpdatedBy: { type: String, enum: ["staff", "admin"] },
  lastUpdatedByName: String,
});

StaffDetailsSchema.index({ staffId: 1 });

module.exports = mongoose.model("StaffDetails", StaffDetailsSchema);
