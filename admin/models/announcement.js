const mongoose = require("mongoose");

const announcementSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  // Who the announcement is for: everyone (staff + students), staff only, or
  // students (parents) only.
  audience: { type: String, enum: ["all", "staff", "parents"], default: "all" },
  // Which students get it (only used when audience is "all" or "parents").
  //   all      – every student (default; also what existing announcements mean)
  //   levels   – every student in the listed classes (Student.level values)
  //   students – only the individually chosen students
  studentTarget: {
    mode: {
      type: String,
      enum: ["all", "levels", "students"],
      default: "all",
    },
    levels: [{ type: String }],
    students: [{ type: mongoose.Schema.Types.ObjectId, ref: "Student" }],
  },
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
  // Who has seen it, and when. `userType` is "staff" or "parents" (a student).
  seen: [
    {
      _id: false,
      userId: { type: mongoose.Schema.Types.ObjectId, required: true },
      userType: { type: String, enum: ["staff", "parents"] },
      seenAt: { type: Date, default: Date.now },
    },
  ],
  // Legacy list of ids (kept in sync with `seen`; older announcements only
  // have this, without timestamps). Used to decide what to show a user.
  seenBy: [{ type: mongoose.Schema.Types.ObjectId }],
  createdAt: { type: Date, default: Date.now },
});

const Announcement = mongoose.model("Announcement", announcementSchema);

module.exports = Announcement;
