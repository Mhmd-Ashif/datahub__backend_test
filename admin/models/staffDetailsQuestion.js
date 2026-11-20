const mongoose = require("mongoose");

/**
 * Validation rule applied to a text answer.
 * Multiple rules can be stacked (e.g. required + minLength + pattern).
 */
const ValidationRuleSchema = new mongoose.Schema(
  {
    rule: {
      type: String,
      enum: [
        "required", // field must not be empty
        "minLength", // minimum character count
        "maxLength", // maximum character count
        "pattern", // regex pattern (string stored as regex source)
        "minValue", // numeric minimum
        "maxValue", // numeric maximum
        "integer", // must be a whole number
        "email", // email format
        "phone", // phone format (10–15 digits)
        "url", // URL format
        "noSpecialChars", // letters/numbers/spaces only
      ],
      required: true,
    },
    value: mongoose.Schema.Types.Mixed, // e.g. 6 for minLength, "^[A-Z]" for pattern
    message: String, // custom error message shown to user
  },
  { _id: false },
);

/**
 * Conditional display rule:
 * "Show this question only when <triggerQuestionId> answer <operator> <triggerValue>"
 */
const ConditionalSchema = new mongoose.Schema(
  {
    triggerQuestionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StaffDetailsQuestion",
    },
    operator: {
      type: String,
      enum: [
        "equals",
        "notEquals",
        "contains",
        "notContains",
        "answered",
        "notAnswered",
      ],
      default: "equals",
    },
    triggerValue: mongoose.Schema.Types.Mixed, // the value to compare against
  },
  { _id: false },
);

const StaffDetailsQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: [
        "text",
        "number",
        "boolean",
        "multiple",
        "date",
        "textarea",
        "email",
        "phone",
      ],
      required: true,
      default: "text",
    },
    options: [String], // for "multiple" type only
    questionNo: Number,
    required: { type: Boolean, default: false },
    placeholder: String,
    helperText: String, // shown below the field in the form
    validations: [ValidationRuleSchema],
    conditional: ConditionalSchema, // if present, question is hidden unless condition met
    // Asked on the public staff registration form only when true. Questions
    // saved before this flag existed have no value and count as true.
    askInRegistration: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model(
  "StaffDetailsQuestion",
  StaffDetailsQuestionSchema,
);
