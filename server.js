const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const studentRoutes = require("./routes/studentRoute.js");
const adminRoutes = require("./routes/adminRoute.js");
const authRoutes = require("./routes/authRoute.js");
const assessmentRoutes = require("./routes/assessmentRoute.js");
const questionRoutes = require("./routes/questionRoute.js");
const homeProgramRoutes = require("./routes/homeProgramRoute.js");
const cors = require("cors");
const customAssessmentRoutes = require("./routes/customAssessmentRoute.js");
const dashboardRoutes = require("./routes/dashboard.js");
const activityRoutes = require("./routes/activity.js");
const students = require("./data/students.js");
const studentService = require("./services/studentService.js");
const teachingLearningMaterialRoutes = require("./routes/teachingLearningMaterialRoutes");
const workSpaceRoutes = require("./routes/workSpaceRoute.js");
const staffMeetingRoutes = require("./routes/staffMeetingRoutes");
const admissionRoutes = require("./admin/routes/admissionRoutes.js");
const admissionFormRoutes = require("./admin/routes/formFields.js");
const basicDetails = require("./data/basicDetails.js");
const {
  Question,
  StaffMeeting,
  Staff,
  TeachingLearningMaterial,
  Student,
  Admin,
  PrimaryAssessment,
  SelfHelpSkillAssessment,
  SecondaryAssessment,
  VocationalAssessment,
  PhysioTherapyAssessment,
  CustomAssessment,
} = require("./models/models.js");
const basicDetailsRoutes = require("./routes/basicDetailsRoute.js");
const pinnedStudentRoutes = require("./routes/pinnedStudentRoute.js");
const historyRoutes = require("./routes/history.js");
const dashboardsRoutes = require("./routes/dashboardRoutes.js");
const cron = require("node-cron");
const axios = require("axios");
const studentOverviewController = require("./controllers/overviewController.js");
const staffLeaveRoutes = require("./admin/routes/staffLeave.routes.js");
const studentLeaveRoutes = require("./admin/routes/studentLeave.routes.js");
const messageRoutes = require("./admin/routes/message.routes.js");
const announcementRoutes = require("./admin/routes/announcement.routes.js");
const StaffDetailsQuestion = require("./admin/models/staffDetailsQuestion.js");
const staffDetailsRoutes = require("./admin/routes/staffDetails.routes.js");
const materialRoute = require("./routes/materialRoute.js");
const materialRequest = require("./routes/materialRequest.js");
const donationRoutes = require("./admin/routes/donation.routes.js");
const studentMasterRoutes = require("./admin/routes/studentMaster.routes.js");
const feeRoutes = require("./admin/routes/fee.routes.js");
const bonafideRoutes = require("./admin/routes/bonafide.routes.js");
const feeConcessionRoutes = require("./admin/routes/feeConcession.routes.js");
const notificationRoutes = require("./admin/routes/notification.routes.js");

dotenv.config();

const app = express();
app.use(express.json());

const corsOptions = {
  options: "*",
};

app.use(cors(corsOptions));

app.get("/", (req, res) => {
  res.status(200).json({ msg: "Welcome to DataHub" });
});

// send request for about every 5 minss
app.get("/api/cronv1", async (req, res) => {
  console.log("app waked via cron V1");
  res.send("V1").status(200);
});
// send request for about every 7 minss
app.get("/api/cronv2", (req, res) => {
  console.log("app waked via Cron V2");
  res.send("V2").status(200);
});
// send request for about every 9 min
app.get("/api/cronv3", (req, res) => {
  console.log("app waked via Cron V3");
  res.send("V3").status(200);
});

app.get("/api/cron", (req, res) => {
  console.log("app waked via backend cron job");
  res.send("V3").status(200);
});

app.get("/api/frontend", (req, res) => {
  console.log("app pinged by frontend");
  res.send("V3").status(200);
});

app.use("/api/students", studentRoutes);

app.use(
  "/api/overview/:studentId",
  studentOverviewController.getStudentOverview
);

// cron.schedule("*/7 * * * *", async () => {
//   try {
//     const response = await axios.get(
//       "https://vrukshstore-tcsz.onrender.com/api/cron"
//     ); // Replace with actual Server 1 URL
//     console.log(`Vruksh store Health Check: ${response.status}`);
//   } catch (error) {
//     console.error(`Error pinging Vruksh store: ${error.message}`);
//   }
// });

app.get("/load", async (req, res) => {
  try {
    const result = await Staff.insertMany(staff);
    res.json(result);
  } catch (error) {
    console.log(error.message);
    res.json({ msg: error.message });
  }
});

// admin & staff routes
app.use("/api/admin", adminRoutes);
app.use("/api/auth", authRoutes);

// assessments-routess logicc
app.use("/api/primary-assessments", assessmentRoutes);
app.use("/api/secondary-assessments", assessmentRoutes);
app.use("/api/vocational-assessments", assessmentRoutes);
app.use("/api/physiotherapy-assessments", assessmentRoutes);
app.use("/api/custom-assessments", assessmentRoutes);
app.use("/api/selfhelp-assessments", assessmentRoutes);

app.use("/api/all-assessments", assessmentRoutes);

// added a unique constrains to fix duplication data - only one child can have one templates
// and speech profile - fixed ✅s
app.use("/api/templatecase", assessmentRoutes);
app.use("/api/speechlanguage", assessmentRoutes);

// question-route
app.use("/api/questions", questionRoutes);

// home
app.use("/api/home", homeProgramRoutes);

app.use("/api/custom", customAssessmentRoutes);

//dashboard
app.use("/api/dashboard", dashboardRoutes);

//activity
app.use("/api/activity", activityRoutes);

// wokspace
app.use("/api/workspace", workSpaceRoutes);

app.use("/api/teaching-learning-materials", teachingLearningMaterialRoutes);

app.use("/api/staff-meetings", staffMeetingRoutes);

app.use("/api/basic", basicDetailsRoutes);

app.use("/api/pin", pinnedStudentRoutes);

app.use("/api/history", historyRoutes);

app.use("/api/dbassessments/db", dashboardsRoutes);

app.use("/api/admissions", admissionRoutes);
app.use("/api/admission-form", admissionFormRoutes);
app.use("/api/staff-leave", staffLeaveRoutes);
app.use("/api/student-leave", studentLeaveRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/staff-details", staffDetailsRoutes);

app.use("/api/materialrequest", materialRequest);
app.use("/api/materialroute", materialRoute);
app.use("/api/donations", donationRoutes);
app.use("/api/student-master", studentMasterRoutes);
app.use("/api/fee-receipts", feeRoutes);
app.use("/api/bonafide", bonafideRoutes);
app.use("/api/feeConcession", feeConcessionRoutes);
app.use("/api/notification", notificationRoutes);

const defaultQuestions = [
  "STAFF NO.",
  "STAFF NAME",
  "DOB",
  "EDUCATIONAL QUALIFICATION",
  "DATE OF JOINING",
  "ADDRESS",
  "MOBILE NO",
  "E-MAIL ID",
  "DESIGNATION",
  "BLOOD GROUP",
  "CASTE",
  "AADHAAR NO",
  "RCI NO",
  "Bank Passbook No",
  "Bank",
  "Branch",
  "Ration card no.",
  "If DIFFERENT ABLED PERSON",
  "TYPE OF DISABILITY",
  "Permanent Disability Book No. ( Alpha & Numaric )",
  "% of Disability",
  "Disability Registration no for receiving grants",
  "UDID No",
  "UDID Validity till",
  "TNCMHIS No",
];

// mongoose.connection.once("open", async () => {
//   const count = await StaffDetailsQuestion.countDocuments();
//   if (count === 0) {
//     const insert = defaultQuestions.map((q) => ({
//       question: q,
//       type: "text", // default type
//     }));
//     await StaffDetailsQuestion.insertMany(insert);
//     console.log("Default staff detail questions loaded.");
//   }
// });

// const syncModels = async () => {
//   console.log("Synchronizing models with the database...");

//   try {
//     // Define the schema sync configurations here
//     const syncConfigurations = {
//       Question: {
//         fields: {
//           branch: [
//             "primary",
//             "secondary",
//             "vocational",
//             "custom",
//             "templatecase",
//             "speechlanguage",
//             "physiotherapy",
//             "selfhelp",
//           ],
//         },
//       },
//       // Add more models and their fields for syncing if needed
//     };

//     for (const [modelName, config] of Object.entries(syncConfigurations)) {
//       const Model = mongoose.model(modelName);

//       for (const [field, validValues] of Object.entries(config.fields)) {
//         console.log(`Checking model: ${modelName}, field: ${field}`);

//         // Find all documents where the field value is not in the valid enum values
//         const invalidDocs = await Model.find({
//           [field]: { $nin: validValues },
//         });

//         if (invalidDocs.length > 0) {
//           console.log(
//             `Found ${invalidDocs.length} invalid values for '${field}' in ${modelName}.`
//           );

//           // Correct or log invalid documents
//           for (const doc of invalidDocs) {
//             console.log(`Updating document ID: ${doc._id}`);

//             // Example: Assign a default value or handle the invalid value
//             doc[field] = validValues[0]; // Replace with the first valid value or your default
//             await doc.save();
//           }
//         } else {
//           console.log(
//             `No invalid values found for '${field}' in ${modelName}.`
//           );
//         }
//       }
//     }

//     console.log("Model synchronization completed.");
//   } catch (error) {
//     console.error("Error during model synchronization:", error);
//   }
// };

// async function updateStudentsArchive() {
//   try {
//       const result = await Student.updateMany({}, { $set: { archive: false } });
//       console.log(`${result.modifiedCount} students updated.`);
//   } catch (error) {
//       console.error('Error updating students:', error);
//   }
// }

console.log(process.env.MONGO_URI);

// const migrateSchemas = async () => {
//   try {
//     // Connect to your MongoDB database

//     // Add pinnedStudents field to all Admin documents
//     await Admin.updateMany(
//       {},
//       { $set: { pinnedStudents: [] } }, // Initialize as an empty array
//       { upsert: false }
//     );

//     // Add pinnedStudents field to all Staff documents
//     await Staff.updateMany(
//       {},
//       { $set: { pinnedStudents: [] } }, // Initialize as an empty array
//       { upsert: false }
//     );

//     console.log("Migration completed successfully.");
//   } catch (error) {
//     console.error("Migration failed:", error);
//   }
// };

async function updateReasonBox() {
  try {
    const result = await Question.updateMany(
      {
        branch: "vocational",
        type: { $in: ["boolean", "multiple-choice"] },
      },
      {
        $set: { reasonBox: true },
      }
    );

    console.log(`Updated ${result.modifiedCount} documents successfully`);
    return result;
  } catch (error) {
    console.error("Error updating documents:", error);
    throw error;
  }
}

async function cleanAssessments() {
  const assessments = await SelfHelpSkillAssessment.find();

  for (const assessment of assessments) {
    const originalLength = assessment.answers.length;

    // Filter out answers with null questionId
    assessment.answers = assessment.answers.filter(
      (ans) => ans.questionId.toString() !== "6711f58c976bb861c9cbb401"
    );

    if (assessment.answers.length !== originalLength) {
      console.log(`Updated assessment: ${assessment._id}`);
      await assessment.save();
    }
  }

  console.log("Cleanup complete.");
}

async function updateAllBranches() {
  try {
    const questions = await Question.find({
      branch: { $in: ["selfhelp", "secondary", "vocational"] },
    });

    for (const question of questions) {
      if (["selfhelp", "secondary"].includes(question.branch)) {
        question.options = ["With Help", "With Verbal Prompt", "Without Help"];
        question.colors = ["red", "blue", "green"];
      } else if (question.branch === "vocational") {
        question.options = ["Full Support", "Minimum Support", "Independent"];
        question.colors = ["red", "blue", "green"];
      }

      await question.save();
      console.log(
        `✅ Updated question: ${question._id} (branch: ${question.branch})`
      );
    }

    console.log("✨ All matching questions updated successfully.");
  } catch (err) {
    console.error("❌ Error updating questions:", err);
  }
}

const normalizeAnswer = (answer, branch) => {
  const mappings = {
    selfhelp: {
      "with help": ["With Help", "red"],
      "with verbal prompt": ["With Verbal Prompt", "blue"],
      "without help": ["Without Help", "green"],
    },
    secondary: {
      "with help": ["With Help", "red"],
      "with verbal prompt": ["With Verbal Prompt", "blue"],
      "without help": ["Without Help", "green"],
    },
    vocational: {
      "full support": ["Full Support", "red"],
      "minimum support": ["Minimum Support", "blue"],
      independent: ["Independent", "green"],
    },
  };

  const lower = answer.toLowerCase();
  const [newAnswer, color] = mappings[branch]?.[lower] || [answer, null];
  return { newAnswer, color };
};

async function updateAssessmentAnswers() {
  try {
    const assessmentsToUpdate = [
      { model: SelfHelpSkillAssessment, branch: "selfhelp" },
      { model: SecondaryAssessment, branch: "secondary" },
      { model: VocationalAssessment, branch: "vocational" },
    ];

    for (const { model, branch } of assessmentsToUpdate) {
      const assessments = await model.find();

      for (const doc of assessments) {
        let updated = false;

        doc.answers = doc.answers.map((ans) => {
          const { newAnswer, color } = normalizeAnswer(ans.answer, branch);
          if (ans.answer !== newAnswer || ans.color !== color) {
            updated = true;
            return {
              ...ans.toObject(),
              answer: newAnswer,
              color,
            };
          }
          return ans;
        });

        if (updated) {
          await doc.save();
          console.log(`✅ Updated assessment: ${doc._id} (${branch})`);
        }
      }
    }

    console.log("🎉 All assessments updated!");
  } catch (err) {
    console.error("❌ Error updating assessments:", err);
  }
}

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("MongoDB Connected");
    // await addStudentMaster();
    // await updateStudentsArchive()
    // console.log('added archived')
    // await syncModels();
    // console.log("synced");
    // await migrateSchemas();
    // updateReasonBox()
    //   .then((result) => console.log("Operation completed"))
    //   .catch((err) => console.log("Operation failed"));
    // await cleanAssessments().catch((err) => console.error(err));
    // await updateAllBranches();
    // await updateAssessmentAnswers();
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};
const StudentMaster = require("./admin/models/studentMaster.js");
const studentMasterData = require("./final.json");
async function addStudentMaster() {
  try {
    await StudentMaster.insertMany(studentMasterData);
    console.log("Student master data added successfully");
  } catch (error) {
    console.log("error adding student master data", error.message);
  }
}

connectDB();

// const assessmentCollections = [
//   PrimaryAssessment,
//   SelfHelpSkillAssessment,
//   SecondaryAssessment,
//   VocationalAssessment,
//   PhysioTherapyAssessment,
//   CustomAssessment,
// ];

// mongoose.connection.once("open", async () => {
//   try {
//     for (const collectionName of assessmentCollections) {
//       console.log(collectionName);
//       await collectionName.updateMany(
//         {},
//         {
//           $set: {
//             startDate: new Date("2000-01-01"),
//             endDate: new Date("2000-01-01"),
//           },
//         }
//       );
//       console.log(`Updated ${collectionName} collection.`);
//     }
//     console.log("All assessments updated successfully.");
//   } catch (error) {
//     console.error("Error updating assessments:", error);
//   } finally {
//     mongoose.connection.close();
//   }
// });

// const crypto = require("crypto");

// const SECRET_KEY = "webgi215.official@gmail.com";

// function encrypt(text, password) {
//   text = text.toString();
//   password = password.toString();

//   const key = crypto.createHash("sha256").update(password).digest();
//   const iv = crypto.randomBytes(16);
//   const cipher = crypto.createCipheriv("aes-256-cbc", key, iv);

//   let encrypted = cipher.update(text, "utf8", "hex");
//   encrypted += cipher.final("hex");

//   return iv.toString("hex") + ":" + encrypted;
// }

// mongoose.connection.on("open", async () => {
//     try {
//         console.log("Database connected. Updating student passwords...");

//         const students = await Student.find();
//         for (let student of students) {
//             if (!student.phone) continue;
//             const encryptedPassword = encrypt(student.phone, SECRET_KEY);
//             await Student.updateOne(
//                 { _id: student._id },
//                 { $set: { password: encryptedPassword } }
//             );
//         }

//         console.log("All student passwords updated with encryption.");
//     } catch (error) {
//         console.error("Error updating passwords:", error);
//     }
// });

// mongoose.connection.on("open", async () => {
//   try {
//     await StudentMaster.updateMany(
//       { feeAmount: { $exists: false } }, // Match documents that have the "archieved" field
//       { $set: { feeAmount: undefined } } // Remove the "archieved" field
//     );
//     console.log("Archieved field removed from all documents");
//   } catch (error) {
//     console.error("Error removing archieved field:", error);
//   }
// });

// function capitalizeFirstLetterOfAnswer(answer) {
//   if (typeof answer !== "string" || answer.trim() === "") return answer;
//   return answer.charAt(0).toUpperCase() + answer.slice(1);
// }

// // Function to update all assessments and capitalize answers
// async function updateAssessmentAnswers() {
//   try {
//     console.log("Connected to MongoDB");

//     // List all assessment models
//     const assessments = [
//       PrimaryAssessment,
//       SelfHelpSkillAssessment,
//       SecondaryAssessment,
//       VocationalAssessment,
//       PhysioTherapyAssessment,
//       CustomAssessment,
//     ];

//     // Loop through each assessment type
//     for (const assessmentModel of assessments) {
//       const assessments = await assessmentModel.find();

//       // Loop through each assessment in the collection
//       for (const assessment of assessments) {
//         // Loop through answers array and capitalize each answer's first letter
//         if (Array.isArray(assessment.answers)) {
//           assessment.answers = assessment.answers.map((answerObj) => {
//             if (answerObj.answer) {
//               answerObj.answer = capitalizeFirstLetterOfAnswer(
//                 answerObj.answer
//               );
//             }
//             return answerObj;
//           });
//         }

//         // Save the updated assessment
//         await assessment.save();
//       }
//     }

//     console.log("Assessment answers updated successfully!");
//   } catch (err) {
//     console.error("Error updating answers:", err);
//   }
// }

// // The function to run after the connection is established
// mongoose.connection.once("open", async () => {
//   await updateAssessmentAnswers();
// });

// Function to capitalize the first letter of each option
// function capitalizeOption(option) {
//   if (typeof option !== "string" || option.trim() === "") return option;
//   return option.charAt(0).toUpperCase() + option.slice(1);
// }
// function capitalizeWords(str) {
//   return str.replace(/\b\w/g, (char) => char.toUpperCase());
// }

// // When MongoDB connection is open
// mongoose.connection.once("open", async () => {
//   console.log("MongoDB connected! Capitalizing student names...");

//   try {
//     // Find all students
//     const students = await Student.find();

//     // Update each student
//     for (const student of students) {
//       const capitalizedName = capitalizeWords(student.name.toLowerCase());

//       // Only update if different
//       if (student.name !== capitalizedName) {
//         student.name = capitalizedName;
//         await student.save();
//         console.log(`Updated student: ${student._id} -> ${student.name}`);
//       }
//     }

//     console.log("All student names capitalized.");
//   } catch (err) {
//     console.error("Error updating student names:", err);
//   }
// });

// // The function to run after the connection is established
// mongoose.connection.once("open", async () => {
//   try {
//     console.log("Connected to MongoDB");

//     // Update all questions
//     const questions = await Question.find();
//     for (const question of questions) {
//       // If the question type is 'multiple-choice', capitalize all options
//       if (
//         question.type === "multiple-choice" &&
//         Array.isArray(question.options)
//       ) {
//         question.options = question.options.map((option) =>
//           capitalizeOption(option)
//         );
//       }

//       await question.save(); // Save the updated question
//     }

//     console.log("Questions updated successfully!");
//   } catch (err) {
//     console.error("Error updating questions:", err);
//   }
// });

// Function to capitalize only the first letter of the sentence
// function capitalizeFirstLetterOfSentence(sentence) {
//   if (typeof sentence !== "string" || sentence.trim() === "") return sentence;

//   // Capitalize only the first letter of the sentence, leave the rest as is
//   return sentence.charAt(0).toUpperCase() + sentence.slice(1);
// }

// // The function to run after the connection is established
// mongoose.connection.once("open", async () => {
//   try {
//     console.log("Connected to MongoDB");

//     // Update all question fields
//     const questions = await Question.find();
//     for (const question of questions) {
//       question.question = capitalizeFirstLetterOfSentence(question.question);
//       await question.save(); // Save the updated question
//     }

//     console.log("Questions updated successfully!");
//   } catch (err) {
//     console.error("Error updating questions:", err);
//   }
// });

// Function to update name to capitalize each word

// mongoose.connection.on("open", async () => {
//   try {
//     const defaultAccess = [
//       { view: "templateCase", canView: false, canEdit: false },
//       { view: "physioTherapy", canView: false, canEdit: false },
//       { view: "occupational", canView: false, canEdit: false },
//       { view: "speechLanguage", canView: false, canEdit: false },
//       { view: "assessments", canView: false, canEdit: false },
//       { view: "specialEducation", canView: false, canEdit: false },
//       { view: "growthAndDevelopment", canView: false, canEdit: false },
//     ];

//     // Update all staff where access is an empty array
//     await Staff.updateMany(
//       { access: { $size: 0 } }, // Match documents where access is an empty array
//       { $set: { access: defaultAccess } } // Set the default access
//     );

//     console.log("Access field populated for all staff with empty access.");
//   } catch (error) {
//     console.error("Error updating access field:", error);
//   }
// });

// const AdminFormField = require("./admin/models/adminFormField");
// const ParentsFormField = require("./admin/models/parentsFormField");

// const adminFields = [
//   // Identification Documents
//   {
//     title: "Identification Documents",
//     questionType: "text",
//     question: "Aadhaar No",
//     questionNo: 1,
//     isRequired: true,
//   },
//   {
//     title: "Identification Documents",
//     questionType: "text",
//     question: "Ration Card No",
//     questionNo: 2,
//     isRequired: true,
//   },
//   {
//     title: "Identification Documents",
//     questionType: "text",
//     question: "TNCMHIS No",
//     questionNo: 3,
//     isRequired: true,
//   },

//   // Disability Information
//   {
//     title: "Disability Information",
//     questionType: "text",
//     question: "Permanent Disability Book No",
//     questionNo: 4,
//     isRequired: true,
//   },
//   {
//     title: "Disability Information",
//     questionType: "text",
//     question: "Type of Disability",
//     questionNo: 5,
//     isRequired: true,
//   },
//   {
//     title: "Disability Information",
//     questionType: "text",
//     question: "Percentage of Disability",
//     questionNo: 6,
//     isRequired: true,
//   },
//   {
//     title: "Disability Information",
//     questionType: "text",
//     question: "Disability Reg No For Grants",
//     questionNo: 7,
//     isRequired: true,
//   },
//   {
//     title: "Disability Information",
//     questionType: "text",
//     question: "UDID No",
//     questionNo: 8,
//     isRequired: true,
//   },
//   {
//     title: "Disability Information",
//     questionType: "date",
//     question: "UDID Validity Till",
//     questionNo: 9,
//     isRequired: true,
//   },

//   // Bank Details
//   {
//     title: "Bank Details",
//     questionType: "text",
//     question: "Bank Passbook No",
//     questionNo: 10,
//     isRequired: true,
//   },
//   {
//     title: "Bank Details",
//     questionType: "text",
//     question: "Bank",
//     questionNo: 11,
//     isRequired: true,
//   },
//   {
//     title: "Bank Details",
//     questionType: "text",
//     question: "Branch",
//     questionNo: 12,
//     isRequired: true,
//   },
// ];

// // Parent form fields grouped by category
// const parentFields = [
//   // Student Basic Information
//   {
//     title: "Student Information",
//     questionType: "text",
//     question: "Full Name",
//     questionNo: 1,
//     isRequired: true,
//   },
//   {
//     title: "Student Information",
//     questionType: "date",
//     question: "Date of Birth",
//     questionNo: 2,
//     isRequired: true,
//   },
//   {
//     title: "Student Information",
//     questionType: "select",
//     question: "Sex",
//     questionNo: 3,
//     options: ["Male", "Female", "Other"],
//     isRequired: true,
//   },
//   {
//     title: "Student Information",
//     questionType: "select",
//     question: "Blood Group",
//     questionNo: 4,
//     options: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"],
//     isRequired: false,
//   },
//   {
//     title: "Student Information",
//     questionType: "text",
//     question: "Mother Tongue",
//     questionNo: 5,
//     isRequired: false,
//   },
//   {
//     title: "Student Information",
//     questionType: "select",
//     question: "Caste",
//     questionNo: 6,
//     options: ["SC", "ST", "OBC", "MBC", "General", "Other"],
//     isRequired: true,
//   },
//   {
//     title: "Student Information",
//     questionType: "text",
//     question: "Other Caste (if selected)",
//     questionNo: 7,
//     isRequired: false,
//     showIf: { question: "Caste", answer: "Other" },
//   },

//   // Parent Information
//   {
//     title: "Parent Information",
//     questionType: "text",
//     question: "Father's Name",
//     questionNo: 8,
//     isRequired: true,
//   },
//   {
//     title: "Parent Information",
//     questionType: "text",
//     question: "Father's Occupation",
//     questionNo: 9,
//     isRequired: false,
//   },
//   {
//     title: "Parent Information",
//     questionType: "phone",
//     question: "Father's Phone",
//     questionNo: 10,
//     isRequired: true,
//   },
//   {
//     title: "Parent Information",
//     questionType: "text",
//     question: "Mother's Name",
//     questionNo: 11,
//     isRequired: true,
//   },
//   {
//     title: "Parent Information",
//     questionType: "text",
//     question: "Mother's Occupation",
//     questionNo: 12,
//     isRequired: false,
//   },
//   {
//     title: "Parent Information",
//     questionType: "phone",
//     question: "Mother's Phone",
//     questionNo: 13,
//     isRequired: true,
//   },
//   {
//     title: "Parent Information",
//     questionType: "select",
//     question: "WhatsApp Number Preference",
//     questionNo: 14,
//     options: ["Father's Number", "Mother's Number", "Both Numbers"],
//     isRequired: true,
//   },

//   // Contact Information
//   {
//     title: "Contact Information",
//     questionType: "email",
//     question: "Email",
//     questionNo: 15,
//     isRequired: true,
//   },
//   {
//     title: "Contact Information",
//     questionType: "textarea",
//     question: "Address",
//     questionNo: 16,
//     isRequired: true,
//   },
//   {
//     title: "Contact Information",
//     questionType: "phone",
//     question: "Emergency Contact Number",
//     questionNo: 17,
//     isRequired: true,
//   },

//   // Family Information
//   {
//     title: "Family Information",
//     questionType: "dynamic",
//     question: "Siblings",
//     questionNo: 18,
//     isRequired: false,
//   },

//   // Medical & Education
//   {
//     title: "Medical & Education",
//     questionType: "textarea",
//     question: "Medicines In Use",
//     questionNo: 19,
//     isRequired: false,
//   },
//   {
//     title: "Medical & Education",
//     questionType: "textarea",
//     question: "Previous Schools",
//     questionNo: 20,
//     isRequired: false,
//   },
//   {
//     title: "Medical & Education",
//     questionType: "textarea",
//     question: "Special Talents",
//     questionNo: 21,
//     isRequired: false,
//   },
// ];

// mongoose.connection.once("open", async () => {
//   console.log("Connected to MongoDB");

//   try {
//     // Clear existing collections (optional - only for development)
//     // await AdminFormField.deleteMany({});
//     // await ParentsFormField.deleteMany({});

//     const adminCount = await AdminFormField.countDocuments();
//     if (adminCount === 0) {
//       console.log("Seeding admin form fields...");
//       await AdminFormField.insertMany(adminFields);
//       console.log(`${adminFields.length} admin fields seeded`);
//     }

//     const parentCount = await ParentsFormField.countDocuments();
//     if (parentCount === 0) {
//       console.log("Seeding parent form fields...");
//       await ParentsFormField.insertMany(parentFields);
//       console.log(`${parentFields.length} parent fields seeded`);
//     }

//     console.log("Database seeding completed");
//   } catch (err) {
//     console.error("Seeding error:", err);
//   } finally {
//     // mongoose.connection.close();
//   }
// });

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
