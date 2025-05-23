const mongoose = require("mongoose");

const feeSchema = new mongoose.Schema(
  {
    receiptNo: { type: String, required: true, unique: true },
    date: { type: Date, required: true },
    registerNo: { type: String, required: true },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    studentName: { type: String, required: true },
    fathersName: { type: String },
    mothersName: { type: String },
    amount: { type: Number, required: true },
    amountInWords: { type: String },
    period: { type: String, required: true }, // e.g. "April 2024"
    towards: { type: String, default: "Tuition Fees" },
    paymentThrough: {
      type: String,
      enum: ["Cash", "Bank", "UPI", "Card"],
      default: "Cash",
    },
    transactionRef: { type: String, default: "" },
    transactionDate: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Fee", feeSchema);
