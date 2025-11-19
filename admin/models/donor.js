const mongoose = require("mongoose");

const donorSchema = new mongoose.Schema(
  {
    salutation: {
      type: String,
      enum: ["Mr.", "Ms.", "Mrs.", "M/s."],
      required: true,
    },
    donorName: { type: String, required: true },
    pan: { type: String },
    address: { type: String },
    paymentMode: {
      type: String,
      enum: ["Cash", "Net Banking", "Cheque"],
      required: true,
    },
    bank: { type: String },
    branch: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Donor", donorSchema);
