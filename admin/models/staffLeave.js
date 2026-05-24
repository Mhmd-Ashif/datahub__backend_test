const mongoose = require("mongoose");

const sessionMsgSchema = new mongoose.Schema({
  msg: String,
  createdAt: { type: Date, default: Date.now },
});

const StaffLeaveSchema = new mongoose.Schema(
  {
    staffId: {  
      type: mongoose.Schema.Types.ObjectId,
      ref: "Staff",
      required: true,
    },
    leaveDate: Date,
    type: { type: String, enum: ["leave", "permission"], required: true },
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
    sessionMsgs: [sessionMsgSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("StaffLeave", StaffLeaveSchema);
