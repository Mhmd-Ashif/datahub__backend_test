const mongoose = require("mongoose");

const announcementSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  audience: { type: String, enum: ["all", "staff", "parents"], default: "all" },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  styling: {
    headerColor: { type: String, default: "#f8f9fa" },
    headerTextColor: { type: String, default: "#212529" },
    bodyColor: { type: String, default: "#ffffff" },
    bodyTextColor: { type: String, default: "#212529" },
    footerColor: { type: String, default: "#f8f9fa" },
    footerTextColor: { type: String, default: "#212529" },
    buttonColor: { type: String, default: "#0d6efd" },
    buttonTextColor: { type: String, default: "#ffffff" },
    buttonText: { type: String, default: "Got it!" },
  },
  seenBy: [{ type: mongoose.Schema.Types.ObjectId }],
  createdAt: { type: Date, default: Date.now },
});

const Announcement = mongoose.model("Announcement", announcementSchema);

module.exports = Announcement;
