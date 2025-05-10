const mongoose = require("mongoose");

const StaffDetailsSchema = new mongoose.Schema({
  staffId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Staff",
    required: true,
  },
  details: [
    {
      questionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "StaffDetailsQuestion",
      },
      answer: mongoose.Schema.Types.Mixed, // allows text, boolean, array etc.
    },
  ],
});

module.exports = mongoose.model("StaffDetails", StaffDetailsSchema);
