const mongoose = require("mongoose");

const StaffDetailsQuestionSchema = new mongoose.Schema({
  question: String,
  type: {
    type: String,
    enum: ["text", "boolean", "multiple"], // supports more types later
    required: true,
  },
  options: [],
  questionNo: Number,
});

module.exports = mongoose.model(
  "StaffDetailsQuestion",
  StaffDetailsQuestionSchema
);
