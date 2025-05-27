const mongoose = require("mongoose");

const bonafideRequestSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    studentName: { type: String, required: true },
    fatherOrMotherName: { type: String, required: true },
    purpose: { type: String, required: true }, // e.g., "passport application", "bank account", etc.
    date: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },
    remarks: { type: String }, // optional admin comments
  },
  { timestamps: true }
);

module.exports = mongoose.model("BonafideRequest", bonafideRequestSchema);
