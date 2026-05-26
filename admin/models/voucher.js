const mongoose = require("mongoose");

const voucherSchema = new mongoose.Schema(
  {
    voucherNumber: { type: String, required: true, unique: true },
    date: { type: Date, required: true },
    amount: { type: Number, required: true },
    amountInWords: { type: String },
    payTo: { type: String, required: true },
    being: { type: String },
    andDebit: { type: String },
    authorisedBy: { type: String },
    paidBy: {
      type: String,
      enum: ["Cash", "Cheque", "NEFT", "IMPS", "Net Banking"],
      required: true,
    },
    drawnOnBank: { type: String },
    chequeNumber: { type: String },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Voucher", voucherSchema);
