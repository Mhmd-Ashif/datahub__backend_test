const express = require("express");
const router = express.Router();
const AdmissionForm = require("../models/admissionForm");
const { Student } = require("../../models/models");
const AdminFormField = require("../models/adminFormField");
const ParentsFormField = require("../models/parentsFormField");
const multer = require("multer");
const path = require("path");
const { createStudent } = require("../../services/studentService");
const fs = require("fs");

const { uploadToS3, deleteFromS3 } = require("../../utils/s3"); // Import the S3 functions
const {
  createStudentMaster,
} = require("../controllers/studentMaster.controller");

// Remove the local storage configuration and replace with memory storage
const storage = multer.memoryStorage(); // Store file in memory for S3 upload

// File filter remains the same
const fileFilter = (req, file, cb) => {
  const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error("Invalid file type. Only JPEG, PNG and GIF are allowed."),
      false,
    );
  }
};

// Configure multer upload middleware
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB file size limit
  },
});

// Photo upload endpoint - updated for S3
router.post("/upload", upload.single("photo"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    // Upload to S3
    const photoUrl = await uploadToS3(req.file);

    res.status(200).json({
      message: "File uploaded successfully to S3",
      url: photoUrl,
    });
  } catch (err) {
    console.error("Error uploading file to S3:", err);
    res.status(500).json({
      error: "Failed to upload file",
      details: err.message,
    });
  }
});

// Serve uploaded files statically
router.use("/uploads", express.static(path.join(__dirname, "../../uploads")));

// Create new admission (initiated)
router.post("/create", async (req, res) => {
  try {
    // Step 1: Fetch all active admin form fields
    const adminFields = await AdminFormField.find({ isActive: true });

    // Step 2: Prepare adminAnswers with default values
    const adminAnswers = adminFields.map((field) => {
      let defaultValue = "";

      switch (field.questionType) {
        case "number":
          defaultValue = 0;
          break;
        case "select":
          defaultValue = "";
          break;
        case "date":
        case "file":
          defaultValue = "";
          break;

        case "textarea":
        case "text":
        default:
          defaultValue = "";
      }

      return {
        questionId: field._id,
        answer: defaultValue,
      };
    });

    console.log("Admin Answers:", adminAnswers);

    // Step 3: Create and save the admission form
    const admission = new AdmissionForm({ adminAnswers, siblings: [] });
    await admission.save();

    res.status(201).json(admission);
  } catch (err) {
    console.log(err);
    res.status(400).json({ error: err.message });
  }
});

// Get all admission forms
router.get("/", async (req, res) => {
  try {
    const forms = await AdmissionForm.find()
      .sort({ createdAt: -1 })
      .populate("studentId")
      .populate("adminAnswers.questionId")
      .populate("parentsAnswers.questionId");
    res.json(forms);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: err.message });
  }
});

// Get single admission form with full question details
router.get("/:id", async (req, res) => {
  try {
    const forms = await AdmissionForm.findById(req.params.id)
      .populate("studentId")
      .populate("adminAnswers.questionId")
      .populate("parentsAnswers.questionId");
    res.json(forms);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// saving admin answers
router.put("/submit-admin/:id", async (req, res) => {
  try {
    const { answers, photoUrl } = req.body;

    // Validate answers against existing questions
    const questionIds = answers.map((a) => a.questionId);
    const questions = await AdminFormField.find({
      _id: { $in: questionIds },
      isActive: true,
    });

    if (questions.length !== answers.length) {
      return res
        .status(400)
        .json({ error: "Some questions are invalid or inactive" });
    }

    const form = await AdmissionForm.findByIdAndUpdate(
      req.params.id,
      { adminAnswers: answers, photoUrl },
      { new: true },
    );

    res.json(form);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// saving parents answers
router.post("/save-progress/:id", async (req, res) => {
  try {
    const { answers, photoUrl, siblings } = req.body;

    // Validate answers against existing questions
    const questionIds = answers.map((a) => a.questionId);
    const questions = await ParentsFormField.find({
      _id: { $in: questionIds },
      isActive: true,
    });

    if (questions.length !== answers.length) {
      return res
        .status(400)
        .json({ error: "Some questions are invalid or inactive" });
    }

    const form = await AdmissionForm.findByIdAndUpdate(
      req.params.id,
      {
        parentsAnswers: answers,
        status: "parents completed",
        photoUrl,
        siblings,
      },
      { new: true },
    );

    res.json(form);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// // Updated final submission route
// router.post("/final-submit/:id", async (req, res) => {
//   try {
//     const form = await AdmissionForm.findById(req.params.id)
//       .populate("adminAnswers.questionId")
//       .populate("parentsAnswers.questionId");

//     if (!form) {
//       return res.status(404).json({ error: "Admission form not found" });
//     }

//     if (form.status !== "parents completed") {
//       return res.status(400).json({ error: "Parents section not completed" });
//     }

//     // Combine all answers and map to student master fields using 'refer'
//     const studentData = {};

//     // Process admin answers
//     form.adminAnswers.forEach((item) => {
//       if (item.questionId.refer) {
//         studentData[item.questionId.refer] = item.answer;
//       }
//     });

//     // Process parents answers
//     form.parentsAnswers.forEach((item) => {
//       if (item.questionId.refer) {
//         studentData[item.questionId.refer] = item.answer;
//       }
//     });

//     // Add any additional fields from the admission form
//     if (form.photoUrl) studentData.photoUrl = form.photoUrl;
//     if (form.siblings && form.siblings.length > 0) {
//       studentData.siblings = form.siblings;
//     }

//     // Create the student master record
//     const studentMaster = await createStudentMaster(studentData);

//     // Update the admission form
//     const updatedForm = await AdmissionForm.findByIdAndUpdate(
//       req.params.id,
//       {
//         status: "finished",
//         studentId: studentMaster.studentId,
//       },
//       { new: true }
//     );

//     res.json({
//       message: "Application completed and student created",
//       form: updatedForm,
//       student: studentMaster,
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(400).json({ error: err.message });
//   }
// });

router.post("/final-submit/:id", async (req, res) => {
  try {
    const form = await AdmissionForm.findById(req.params.id)
      .populate("adminAnswers.questionId")
      .populate("parentsAnswers.questionId");

    if (!form) {
      return res.status(404).json({ error: "Admission form not found" });
    }

    if (form.status !== "parents completed") {
      return res.status(400).json({ error: "Parents section not completed" });
    }

    // Combine all answers and map to student master fields using 'refer'
    const studentData = {};
    let bankName = null;
    let bankBranch = null;

    // Helper to process answers (used for both admin and parent)
    const processAnswers = (answers) => {
      answers.forEach((item) => {
        if (item?.questionId?.refer) {
          const refer = item.questionId.refer;
          const answer = item.answer ?? "";

          if (refer === "bankName") {
            bankName = answer;
          } else if (refer === "bankBranch") {
            bankBranch = answer;
          } else {
            studentData[refer] = answer;
          }
        }
      });
    };

    // Process both answer sets
    processAnswers(form.adminAnswers || []);
    processAnswers(form.parentsAnswers || []);

    // Combine bankName + bankBranch if either is present
    if (bankName || bankBranch) {
      studentData.bankAndBranch = [bankName, bankBranch]
        .filter(Boolean)
        .join(" - ");
    }

    // Add any additional fields from the admission form
    if (form.photoUrl) studentData.photoUrl = form.photoUrl;
    if (form.siblings && form.siblings.length > 0) {
      studentData.siblings = form.siblings;
    }

    // Create the student master record
    const studentMaster = await createStudentMaster(studentData);

    // Update the admission form
    const updatedForm = await AdmissionForm.findByIdAndUpdate(
      req.params.id,
      {
        status: "finished",
        studentId: studentMaster.studentId,
      },
      { new: true },
    );

    res.json({
      message: "Application completed and student created",
      form: updatedForm,
      student: studentMaster,
    });
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
});

router.put("/update-fields/:id", async (req, res) => {
  try {
    const {
      adminAnswersUpdated = [],
      parentsAnswersUpdated = [],
      updatedPhotoUrl,
      siblings = [],
    } = req.body;

    const form = await AdmissionForm.findById(req.params.id);
    if (!form) {
      return res.status(404).json({ error: "Admission form not found" });
    }

    // ✅ Update admin answers
    if (adminAnswersUpdated.length > 0) {
      const validAdminIds = await AdminFormField.find({
        _id: { $in: adminAnswersUpdated.map((a) => a.questionId) },
        isActive: true,
      });

      if (validAdminIds.length !== adminAnswersUpdated.length) {
        return res.status(400).json({ error: "Invalid admin questions" });
      }

      adminAnswersUpdated.forEach((incoming) => {
        const index = form.adminAnswers.findIndex(
          (a) => a.questionId.toString() === incoming.questionId,
        );
        if (index !== -1) {
          form.adminAnswers[index].answer = incoming.answer;
        }
      });
    }

    // ✅ Update parent answers
    if (parentsAnswersUpdated.length > 0) {
      const validParentIds = await ParentsFormField.find({
        _id: { $in: parentsAnswersUpdated.map((a) => a.questionId) },
        isActive: true,
      });

      if (validParentIds.length !== parentsAnswersUpdated.length) {
        return res.status(400).json({ error: "Invalid parent questions" });
      }

      parentsAnswersUpdated.forEach((incoming) => {
        const index = form.parentsAnswers.findIndex(
          (a) => a.questionId.toString() === incoming.questionId,
        );
        if (index !== -1) {
          form.parentsAnswers[index].answer = incoming.answer;
        }
      });
    }

    // ✅ Update photo URL if provided
    if (updatedPhotoUrl) {
      form.photoUrl = updatedPhotoUrl;
    }

    // ✅ Update siblings if provided
    if (siblings.length > 0) {
      form.siblings = siblings.map((sibling) => ({
        name: sibling.name,
        age: sibling.age,
        relation: sibling.relation,
      }));
    }

    await form.save();
    res.json({ message: "Form updated successfully", form });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Delete admission and shift admissionNumbers
router.delete("/delete/:id", async (req, res) => {
  try {
    const formToDelete = await AdmissionForm.findById(req.params.id);
    if (!formToDelete) {
      return res.status(404).json({ error: "Admission form not found" });
    }

    const deletedNumber = formToDelete.admissionNumber;

    // Delete the target form
    await formToDelete.deleteOne();

    // Decrement admissionNumber for forms with higher numbers
    const updated = await AdmissionForm.updateMany(
      { admissionNumber: { $gt: deletedNumber } },
      { $inc: { admissionNumber: -1 } },
    );

    res.json({
      message: `Admission form deleted. ${updated.modifiedCount} admissionNumbers shifted.`,
      deletedAdmissionNumber: deletedNumber,
    });
  } catch (err) {
    console.error("Delete error:", err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
