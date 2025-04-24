const mongoose = require("mongoose");

const AnswerSchema = new mongoose.Schema({
  questionId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },
  answer: {
    type: mongoose.Schema.Types.Mixed,
    required: true,
  },
});

const AdmissionSchema = new mongoose.Schema(
  {
    admissionNumber: {
      type: Number,
      unique: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      default: null,
    },
    status: {
      type: String,
      enum: ["initiated", "parents completed", "finished"],
      default: "initiated",
    },
    adminAnswers: [
      {
        questionId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "AdminFormField",
          required: true,
        },
        answer: {
          type: mongoose.Schema.Types.Mixed,
          required: true,
        },
      },
    ],
    parentsAnswers: [
      {
        questionId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "ParentsFormField",
          required: true,
        },
        answer: {
          type: mongoose.Schema.Types.Mixed,
          required: true,
        },
      },
    ],
    photoUrl: String,
    siblings: [
      {
        name: String,
        age: String,
        relation: {
          type: String,
          enum: [
            "Younger Brother",
            "Younger Sister",
            "Elder Brother",
            "Elder Sister",
          ],
        },
      },
    ],
  },
  { timestamps: true }
);

// Auto-increment admission number starting from 197
AdmissionSchema.pre("save", async function (next) {
  if (this.isNew) {
    const last = await this.constructor.findOne().sort({ admissionNumber: -1 });
    this.admissionNumber = last ? last.admissionNumber + 1 : 197;
  }
  next();
});

module.exports = mongoose.model("AdmissionForm", AdmissionSchema);
