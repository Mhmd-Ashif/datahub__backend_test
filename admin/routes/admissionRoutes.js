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

// Configure storage for uploaded files
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Create uploads directory if it doesn't exist
    const uploadDir = path.join(__dirname, "../../uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename with timestamp
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, "student-" + uniqueSuffix + ext);
  },
});

// File filter to allow only images
const fileFilter = (req, file, cb) => {
  const allowedTypes = ["image/jpeg", "image/png", "image/gif"];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error("Invalid file type. Only JPEG, PNG and GIF are allowed."),
      false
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

// Photo upload endpoint
router.post("/upload", upload.single("photo"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    // Construct the URL to access the uploaded file
    const photoUrl = `/uploads/${req.file.filename}`;

    res.status(200).json({
      message: "File uploaded successfully",
      url: photoUrl,
      filename: req.file.filename,
    });
  } catch (err) {
    console.error("Error uploading file:", err);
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
      { new: true }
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
      { new: true }
    );

    res.json(form);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Final submission by admin (creates user & links to form)
router.post("/final-submit/:id", async (req, res) => {
  try {
    const form = await AdmissionForm.findById(req.params.id);

    if (!form) {
      return res.status(404).json({ error: "Admission form not found" });
    }

    if (form.status !== "parents completed") {
      return res.status(400).json({ error: "Parents section not completed" });
    }

    // 📌 Extract name and phone from parentsAnswers
    const fullNameAnswer = form.parentsAnswers.find(
      (a) => a.questionId.toString() === "68071e6e64e0dbcbf760d572"
    );
    const phoneAnswer = form.parentsAnswers.find(
      (a) => a.questionId.toString() === "68071e6e64e0dbcbf760d57b"
    );
    const genderAnswer = form.parentsAnswers.find(
      (a) => a.questionId.toString() === "68071e6e64e0dbcbf760d574"
    );

    if (!fullNameAnswer || !phoneAnswer) {
      return res.status(400).json({ error: "Required parent answers missing" });
    }

    const name = fullNameAnswer.answer;
    const phone = phoneAnswer.answer;
    const gender = genderAnswer.answer;

    // 🔢 Get current max registerNo among active students
    const lastStudent = await Student.find({ isArchived: { $ne: true } })
      .sort({ registerNo: -1 })
      .limit(1);
    console.log(lastStudent);

    const nextRegisterNo =
      lastStudent.length > 0 ? lastStudent[0].registerNo + 1 : 1;

    const response = await createStudent({
      name,
      phone,
      gender: gender.toLowerCase(),
      password: phone,
      registerNo: nextRegisterNo,
    });

    const updatedForm = await AdmissionForm.findByIdAndUpdate(
      req.params.id,
      { studentId: response._id, status: "finished" },
      { new: true }
    );

    res.json({
      message: "Application completed",
      form: updatedForm,
      student: response,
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
          (a) => a.questionId.toString() === incoming.questionId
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
          (a) => a.questionId.toString() === incoming.questionId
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

module.exports = router;
