const mongoose = require("mongoose");

const donationSchema = new mongoose.Schema(
  {
    salutation: {
      type: String,
      enum: ["Mr.", "Ms.", "Mrs.", "M/s."],
      required: true,
    },
    donorName: { type: String, required: true },
    pan: { type: String },
    address: { type: String },
    receiptNumber: { type: String, required: true, unique: true },
    date: { type: Date, required: true },
    amount: { type: Number, required: true },
    paymentMode: {
      type: String,
      enum: ["Cash", "Net Banking", "Cheque", "IMPS"],
      required: true,
    },
    transactionReference: { type: String },
    bank: { type: String },
    branch: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Donation", donationSchema);
