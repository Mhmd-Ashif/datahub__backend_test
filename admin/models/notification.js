const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    for: {
      type: String,
      enum: ["staff", "admin", "superAdmin"],
      required: true,
    },
    content: { type: String, required: true },
    navLink: { type: String }, // e.g., "/student/123"
    seenBy: [{ type: mongoose.Schema.Types.ObjectId }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Notification", notificationSchema);
