const mongoose = require("mongoose");

const basicDetailsSchema = new mongoose.Schema(
  {
    title: String,
    question: String,
    type: {
      type: String,
      enum: [
        "text",
        "number",
        "select",
        "multiple-choice",
        "date",
        "boolean",
        "email",
        "url",
        "textarea",
        "radio",
        "checkbox",
      ],
    },
    options: [String],
    questionNo: Number,
    referenceField: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("StudentBasicDetails", basicDetailsSchema);
