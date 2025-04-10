const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    studentName: {
      type: String,
      required: true,
    },
    action: {
      type: String,
      required: true,
    },
    studentId: {
      type: String,
      required: true,
    },
    isAdminRead: {
      type: Boolean,
      default: false,
    },
    readedStaffs: [
      {
        staffId: {
          type: String,
        },
        staffName: {
          type: String,
        },
        readAt: {
          type: Date,
        },
        isRead: {
          type: Boolean,
        },
      },
    ],
    readAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Notification", notificationSchema);
