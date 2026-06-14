const mongoose = require("mongoose");

const StaffRegistrationSchema = new mongoose.Schema(
  {
    token: { type: String, required: true, unique: true },
    initiatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Staff",
      required: true,
    },
    registrationInitiatedDate: { type: Date, default: Date.now },
    registrationSubmittedDate: { type: Date },
    status: {
      type: String,
      enum: ["pending", "submitted", "approved", "rejected"],
      default: "pending",
    },
    formAnswers: [
      {
        questionId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "StaffDetailsQuestion",
        },
        answer: mongoose.Schema.Types.Mixed,
      },
    ],
    // Only name + photo from invitee; role/userId/password handled by admin at approval
    submittedData: {
      userName: String,
      photoUrl: String,
    },
    createdStaffId: { type: mongoose.Schema.Types.ObjectId, ref: "Staff" },
    rejectionReason: String,
    expiresAt: Date,
    tempPhotoUrl: String,
    // Stored once after approval so admin can see/copy credentials
    generatedUserId: String,
    generatedPassword: String,
  },
  { timestamps: true },
);

StaffRegistrationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("StaffRegistration", StaffRegistrationSchema);
