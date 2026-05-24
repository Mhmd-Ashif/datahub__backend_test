// models/adminLeave.js
const mongoose = require("mongoose");

const AdminLeaveSchema = new mongoose.Schema(
  {
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "submittedByModel",
      required: true,
    },
    submittedByModel: {
      type: String,
      enum: ["Admin", "Staff"],
      required: true,
    },
    role: {
      type: String,
      enum: ["adminadmin", "principal", "headOfPhysioTherapy", "headOfTeacherAssistant"],
      required: true,
    },
    type: { type: String, enum: ["leave", "permission"], required: true },
    leaveDate: Date,
    permissionDate: Date,
    permissionTimingFrom: String,
    permissionTimingTo: String,
    from: Date,
    to: Date,
    reason: {
      type: String,
      enum: ["Not feeling well", "Out of station", "Family function", "Other"],
      required: true,
    },
    otherReason: String,
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AdminLeave", AdminLeaveSchema);