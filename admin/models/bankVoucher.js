const mongoose = require("mongoose");

const bankVoucherSchema = new mongoose.Schema(
  {
    bankVoucherNumber: { type: String, required: true, unique: true },
    date: { type: Date, required: true },
    amount: { type: Number, required: true },
    amountInWords: { type: String },
    payTo: { type: String, required: true },
    being: { type: String },
    andDebit: { type: String },
    authorisedBy: { type: String },
    paidBy: {
      type: String,
      enum: ["Cheque", "NEFT", "IMPS", "Net Banking"],
      required: true,
    },
    drawnOnBank: { type: String },
    chequeNumber: { type: String },
    referenceNumber: { type: String },
    transactionDate: { type: Date },
  },
  { timestamps: true },
);

module.exports = mongoose.model("BankVoucher", bankVoucherSchema);
