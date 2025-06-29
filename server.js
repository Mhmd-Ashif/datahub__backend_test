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
const { Staff } = require("./models/models.js");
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
const StudentMaster = require("./admin/models/studentMaster.js");
const BulkDelete = require("./admin/routes/bulkdelete.routes.js");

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
app.use("/api/admin/leave/bulk-delete", BulkDelete);

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("MongoDB Connected");
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

connectDB();

// const ParentsFormField = require("./admin/models/parentsFormField.js");
// const AdminFormField = require("./admin/models/adminFormField.js");

// const parentsUpdates = [
//   { _id: "68071e6e64e0dbcbf760d572", refer: "name" },
//   { _id: "68071e6e64e0dbcbf760d573", refer: "dob" },
//   { _id: "68071e6e64e0dbcbf760d574", refer: "sex" },
//   { _id: "68071e6e64e0dbcbf760d575", refer: "bloodGroup" },
//   { _id: "68071e6e64e0dbcbf760d576", refer: "motherTongue" },
//   { _id: "68071e6e64e0dbcbf760d577", refer: "caste" },
//   { _id: "68071e6e64e0dbcbf760d578", refer: "otherCaste" },
//   { _id: "68071e6e64e0dbcbf760d579", refer: "fathersName" },
//   { _id: "68071e6e64e0dbcbf760d57a", refer: "fathersOccupation" },
//   { _id: "68071e6e64e0dbcbf760d57b", refer: "mobileNo1" },
//   { _id: "68071e6e64e0dbcbf760d57c", refer: "mothersName" },
//   { _id: "68071e6e64e0dbcbf760d57d", refer: "NA" },
//   { _id: "68071e6e64e0dbcbf760d57e", refer: "mobileNo2" },
//   { _id: "68071e6e64e0dbcbf760d57f", refer: "whatsappNumberPreference" },
//   { _id: "68071e6e64e0dbcbf760d580", refer: "email" },
//   { _id: "68071e6e64e0dbcbf760d581", refer: "address" },
//   { _id: "68071e6e64e0dbcbf760d582", refer: "emergencyContactNumber" },
//   { _id: "68071e6e64e0dbcbf760d584", refer: "medicinesInUse" },
//   { _id: "68071e6e64e0dbcbf760d585", refer: "previousSchools" },
//   { _id: "68071e6e64e0dbcbf760d586", refer: "specialTalents" },
// ];

// const adminUpdates = [
//   { _id: "68071e6e64e0dbcbf760d564", refer: "aadharNo" },
//   { _id: "68071e6e64e0dbcbf760d565", refer: "rationCardNo" },
//   { _id: "68071e6e64e0dbcbf760d566", refer: "tncmhisNo" },
//   { _id: "68071e6e64e0dbcbf760d567", refer: "pdBookNo" },
//   { _id: "68071e6e64e0dbcbf760d568", refer: "typeOfDisabilityInBook" },
//   { _id: "68071e6e64e0dbcbf760d569", refer: "percentOfDisability" },
//   { _id: "68071e6e64e0dbcbf760d56a", refer: "disabilityGrantRegNo" },
//   { _id: "68071e6e64e0dbcbf760d56b", refer: "udidNo" },
//   { _id: "68071e6e64e0dbcbf760d56c", refer: "udidValidityTill" },
//   { _id: "68071e6e64e0dbcbf760d56d", refer: "bankAccountNo" },
//   { _id: "68071e6e64e0dbcbf760d56e", refer: "bankAndBranch" },
//   { _id: "68071e6e64e0dbcbf760d56f", refer: "bankBranch" },
// ];

// mongoose.connection.once("open", async () => {
//   console.log("MongoDB connected. Starting updates...");

//   // Update all StudentMaster documents to add siblings array if not present
//   try {
//     const updateResult = await StudentMaster.updateMany(
//       { siblings: { $exists: false } },
//       { $set: { siblings: [] } }
//     );
//     console.log(
//       `StudentMaster updated with siblings: ${updateResult.modifiedCount} documents modified.`
//     );
//   } catch (err) {
//     console.error("Error during update:", err);
//   } finally {
//     mongoose.connection.close();
//   }
// });

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
