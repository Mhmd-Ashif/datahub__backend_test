const mongoose = require("mongoose");

const NewsletterSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    status: {
      type: String,
      enum: ["active", "disabled"],
      default: "active",
    },
    submittedDate: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

// updatedDate is handled by mongoose timestamps (updatedAt)
module.exports = mongoose.model("Newsletter", NewsletterSchema);
