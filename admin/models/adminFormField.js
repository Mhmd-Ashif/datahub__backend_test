const mongoose = require("mongoose");

const AdminFormFieldSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },
    questionType: {
      type: String,
      enum: ["text", "number", "date", "select", "textarea", "file"],
      required: true,
    },
    question: {
      type: String,
      required: true,
    },
    questionNo: {
      type: Number,
      required: true,
      unique: true,
    },
    options: {
      type: [String],
      default: undefined,
    },
    isRequired: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    //new
    refer: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("AdminFormField", AdminFormFieldSchema);
