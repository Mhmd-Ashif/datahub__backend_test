const mongoose = require("mongoose");

const feeConcessionRequestSchema = new mongoose.Schema(
  {
    concessionReceiptNo: { type: String, required: true, unique: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "StudentMaster" },
    studentName: { type: String },
    fatherOrMotherName: { type: String },
    reason: { type: String },
    requestedAmount: { type: String },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },
    remarks: { type: String },
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "FeeConcessionRequest",
  feeConcessionRequestSchema
);
