const mongoose = require("mongoose");

const sessionMsgSchema = new mongoose.Schema({
  msg: String,
  createdAt: { type: Date, default: Date.now },
});

const StudentLeaveSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    leaveDate: Date,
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
    sessionMsgs: [sessionMsgSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("StudentLeave", StudentLeaveSchema);
